"""Build a public source kit with the Windows host, but no generated VM assets."""
import io
import os
import subprocess
import sys
from datetime import datetime, timezone
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

ROOT = Path(__file__).resolve().parent.parent
os.chdir(ROOT)

if sys.platform != "win32":
    sys.exit("The Windows kit must be built on Windows x64.")
if subprocess.check_output(["git", "status", "--porcelain"], text=True).strip():
    sys.exit("Commit changes before packaging so the executable matches the source.")

commit = subprocess.check_output(["git", "rev-parse", "HEAD"], text=True).strip()
subprocess.run(["cmd.exe", "/d", "/c", "npm run desktop:stage"], check=True)
archive = subprocess.check_output(["git", "archive", "--format=zip", "--prefix=orbit/", "HEAD"])
destination = ROOT / "dist/download/Orbit-Windows-Source.zip"
files = {
    "Orbit-update.exe": "Orbit.exe",
    "Microsoft.Web.WebView2.Core.dll": "Microsoft.Web.WebView2.Core.dll",
    "Microsoft.Web.WebView2.WinForms.dll": "Microsoft.Web.WebView2.WinForms.dll",
    "WebView2Loader.dll": "WebView2Loader.dll",
    "LICENSE.txt": "LICENSE.txt",
    "NOTICE.txt": "NOTICE.txt",
}
with ZipFile(io.BytesIO(archive)) as source, ZipFile(destination, "w", ZIP_DEFLATED) as kit:
    for entry in source.infolist():
        kit.writestr(entry, source.read(entry))
    for original, target in files.items():
        kit.write(ROOT / "cache/desktop" / original, "orbit/cache/desktop/" + target)
    kit.writestr("orbit/BUILD-INFO.txt", (
        f"Orbit Windows source kit\nSource commit: {commit}\n"
        f"Built: {datetime.now(timezone.utc).isoformat()}\n\n"
        "The included host is unsigned and is not standalone. Extract the whole kit, "
        "read INSTALL.md and run Install Orbit.cmd before opening Orbit. "
        "Setup downloads and builds the Linux guests and dependencies. "
        "The kit contains no generated guest images or model weights.\n"
    ))
print("Built", destination, "from", commit)
