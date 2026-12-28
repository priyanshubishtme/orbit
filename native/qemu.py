"""Set up QEMU privately for Orbit if it is not already installed."""
from hashlib import sha512
from pathlib import Path
import os
import shutil
import subprocess
import sys
import urllib.request

name = "qemu-w64-setup-20261218.exe"
digest = "ce9e978ccf715a9cb987c7097ce7e99eb60567af771672eb215895943e89e3e0fa86dafa21394cd4dcfcb9b3f796515c43daa3dd1bef8983917bcc0466a6d2c8"
cache = Path("cache").resolve()
folder = cache / "qemu"
local = folder / "qemu-system-x86_64.exe"


def check(exe):
    result = subprocess.run([str(exe), "--version"], capture_output=True, text=True, check=True)
    print(result.stdout.splitlines()[0])


def install():
    if os.getenv("QEMU"):
        check(os.environ["QEMU"])
        return
    if local.exists() and (folder / "share").is_dir():
        check(local)
        return
    exe = shutil.which("qemu-system-x86_64")
    if exe:
        check(exe)
        return
    seven = shutil.which("7z") or Path(os.environ["ProgramFiles"]) / "7-Zip" / "7z.exe"
    if not Path(seven).is_file():
        sys.exit("Install 7-Zip from https://www.7-zip.org/ or add QEMU to PATH and run setup again.")
    cache.mkdir(exist_ok=True)
    archive = cache / name
    tmp = archive.with_suffix(".part")
    if not archive.is_file():
        print("Downloading QEMU for the local Linux server...", flush=True)
        with urllib.request.urlopen("https://qemu.weilnetz.de/w64/2026/" + name, timeout=120) as response, tmp.open("wb") as out:
            total = int(response.headers.get("Content-Length", 0))
            while block := response.read(4 * 1024 * 1024):
                out.write(block)
                if total:
                    print(f"ORBIT_PROGRESS {12+int(14*out.tell()/total)} Downloading QEMU - {out.tell()//1000000} of {total//1000000} MB", flush=True)
    print("ORBIT_PROGRESS 27 Verifying and extracting QEMU", flush=True)
    source = archive if archive.is_file() else tmp
    with source.open("rb") as f:
        h = sha512()
        for block in iter(lambda: f.read(1024*1024), b""):
            h.update(block)
    if h.hexdigest() != digest:
        sys.exit("QEMU download failed verification. Check " + str(source))
    if source == tmp:
        tmp.replace(archive)
    # Extract the verified distribution, without executing the Windows installer.
    subprocess.run([str(seven), "x", "-y", "-o"+str(folder), str(archive), "*.dll", "qemu-system-x86_64.exe", "share/*"], check=True, stdout=subprocess.DEVNULL)
    check(local)


if __name__ == "__main__":
    install()
