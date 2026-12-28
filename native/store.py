"""Stage only the runtime application, then use the Windows SDK to pack and verify it."""
import argparse, os, shutil, subprocess, tempfile, zipfile
from pathlib import Path
from xml.etree import ElementTree
from xml.sax.saxutils import escape, quoteattr

root = Path(__file__).resolve().parents[1]
os.chdir(root)
parser = argparse.ArgumentParser()
parser.add_argument("--identity", default="Orbit.StudyDesktop")
parser.add_argument("--publisher", default="CN=Priyanshu Bisht")
parser.add_argument("--publisher-name", default="Priyanshu Bisht")
parser.add_argument("--version", default="1.1.0.0")
args = parser.parse_args()
if args.version.split(".")[-1] != "0":
    parser.error("Use a Store version ending in .0")
sdk = root / "cache/sdk-buildtools/bin/10.0.28000.0/x64/makeappx.exe"
work = Path(tempfile.mkdtemp(dir=root/"cache",prefix="store-"))
stage = work/"app"
package = work/"package"
package.mkdir()
stage.mkdir()
print("Build directory",work,flush=True)

def run(*cmd,cwd=root):
    subprocess.run(cmd,cwd=cwd,check=True)

def copy(name, target=None):
    dest=stage/(target or name)
    dest.parent.mkdir(parents=True,exist_ok=True)
    shutil.copyfile(name,dest)

for f in ["server.mjs","drive.mjs","open-orbit.mjs","assistant.mjs","reader.mjs","control-actions.js",
          "courses.js","challenges.js","model.mjs","package.json","package-lock.json","NOTICES.md"]:
    copy(f)
run("cmd.exe","/d","/c","npm ci --omit=optional --omit=dev --ignore-scripts --prefer-offline --no-audit --no-fund",cwd=stage)
# Include the matching CPU backend only. GPU distributions add hundreds of MB.
cpu = Path("node_modules/@node-llama-cpp/win-x64")
if not (stage/cpu).exists():
    shutil.copytree(cpu,stage/cpu)
run("node","native/build.mjs","--staged")
for name in ["Microsoft.Web.WebView2.Core.dll","Microsoft.Web.WebView2.WinForms.dll","WebView2Loader.dll","LICENSE.txt","NOTICE.txt","Orbit.ico"]:
    copy("cache/desktop/"+name)
copy("cache/desktop/Orbit-update.exe","cache/desktop/Orbit.exe")
with zipfile.ZipFile("cache/installer-inputs/node-v24.24.0.zip") as archive:
    for name in ("node.exe","LICENSE"):
        dest=stage/"runtime"/name
        dest.parent.mkdir(exist_ok=True)
        dest.write_bytes(archive.read("node-v24.24.0-win-x64/"+name))
for name in ("catalog.json","vmlinuz-virt","lean.gz","root-v2.gz"):
    copy("cache/server/"+name)
for name in Path("cache/qemu").glob("*.dll"):
    copy(name)
copy("cache/qemu/qemu-system-x86_64.exe")
shutil.copytree("cache/qemu/share",stage/"cache/qemu/share")
for name in ("index.html","night.png","orbit.svg"):
    copy("dist/"+name)
for name in ("assets","vm","download"):
    shutil.copytree("dist/"+name,stage/"dist"/name,ignore=shutil.ignore_patterns("*.zip","*.exe","*.msix*"))
for size in (44,150):
    copy("native/Orbit%d.png"%size,"Orbit%d.png"%size)
manifest=f'''<?xml version="1.0" encoding="utf-8"?>
<Package xmlns="http://schemas.microsoft.com/appx/manifest/foundation/windows10"
 xmlns:uap="http://schemas.microsoft.com/appx/manifest/uap/windows10"
 xmlns:uap10="http://schemas.microsoft.com/appx/manifest/uap/windows10/10"
 xmlns:rescap="http://schemas.microsoft.com/appx/manifest/foundation/windows10/restrictedcapabilities">
 <Identity Name={quoteattr(args.identity)} Version={quoteattr(args.version)} Publisher={quoteattr(args.publisher)} ProcessorArchitecture="x64"/>
 <Properties><DisplayName>Orbit</DisplayName><PublisherDisplayName>{escape(args.publisher_name)}</PublisherDisplayName>
 <Description>Orbit study desktop with Linux and focus tools</Description><Logo>Orbit150.png</Logo></Properties>
 <Resources><Resource Language="en-us"/></Resources>
 <Dependencies><TargetDeviceFamily Name="Windows.Desktop" MinVersion="10.0.19041.0" MaxVersionTested="10.0.26100.0"/></Dependencies>
 <Capabilities><rescap:Capability Name="runFullTrust"/><DeviceCapability Name="microphone"/></Capabilities>
 <Applications>
 <Application Id="Orbit" Executable="cache\\desktop\\Orbit.exe" uap10:RuntimeBehavior="packagedClassicApp" uap10:TrustLevel="mediumIL">
 <uap:VisualElements DisplayName="Orbit" Description="Orbit study desktop" Square150x150Logo="Orbit150.png" Square44x44Logo="Orbit44.png" BackgroundColor="#171A2C"/>
 </Application>
 </Applications>
</Package>'''
(stage/"AppxManifest.xml").write_text(manifest,encoding="utf8")
msix=package/"Orbit-x64.msix"
output=work/"Orbit.msixbundle"
with (work/"pack.log").open("w",encoding="utf8") as log:
    for command in [
        [sdk,"pack","/d",stage,"/p",msix,"/o"],
        [sdk,"bundle","/d",package,"/p",output,"/o"],
    ]:
        print("Running",command[1],flush=True)
        result=subprocess.run(command,cwd=root,stdout=log,stderr=subprocess.STDOUT)
        if result.returncode:
            raise RuntimeError("Packaging failed. See "+str(work/"pack.log"))
with zipfile.ZipFile(output) as bundle:
    assert bundle.testzip() is None and "Orbit-x64.msix" in bundle.namelist()
with zipfile.ZipFile(msix) as app:
    assert app.testzip() is None
    entry=ElementTree.fromstring(app.read("AppxManifest.xml")).find(".//{*}Application")
    assert entry.attrib["Executable"].replace(chr(92),"/")=="cache/desktop/Orbit.exe"
    assert "cache/desktop/Orbit.exe" in app.namelist()
    assert not any(n.lower().endswith((".raw",".gguf",".pfx","orbitsetup.exe")) for n in app.namelist())
shutil.copyfile(output,root/"cache/Orbit.msixbundle")
print("Verified unsigned desktop bundle",output,output.stat().st_size)
