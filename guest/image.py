"""Build a transient Linux teaching image without mount privileges."""
from pathlib import Path
import gzip, hashlib, stat, tarfile, sys, urllib.request

src = Path(__file__).parent
dest = Path(sys.argv[1])
dest.mkdir(exist_ok=True, parents=True)
import shutil
base = "https://dl-cdn.alpinelinux.org/alpine/v3.22/"
cache=Path("cache")
cache.mkdir(exist_ok=True)
files={}
for name in ["v86.wasm","v86-fallback.wasm","libv86.js"]:
    shutil.copy(Path("node_modules/v86/build")/name,dest)
shutil.copy("node_modules/v86/LICENSE",dest/"v86-license.txt")
for line in (src/"downloads.sha256").read_text().splitlines():
    digest,name=line.split()
    path=cache/name
    if not path.exists():
        url=base+("main/x86/" if name.endswith(".apk") else "releases/x86/")+name
        if name=="vmlinuz-lts": url=base+"releases/x86/netboot/"+name
        if name.endswith(".bin"): url="https://raw.githubusercontent.com/copy/v86/3d290f2/bios/"+name
        data=urllib.request.urlopen(url,timeout=90).read()
        assert hashlib.sha256(data).hexdigest()==digest
        path.write_bytes(data)
    if hashlib.sha256(path.read_bytes()).hexdigest()!=digest: sys.exit("Checksum mismatch "+name)
    if name.endswith(".bin") or name=="vmlinuz-lts":
        shutil.copy(path,dest)
        continue
    with tarfile.open(path, ignore_zeros=True) as tar:
        for entry in tar:
            key = entry.name.removeprefix("./")
            if not key or key.startswith((".", "/")) or ".." in Path(key).parts:
                continue
            if entry.isdir():
                files[key] = (stat.S_IFDIR | entry.mode, b"")
            elif entry.issym():
                files[key] = (stat.S_IFLNK | 0o777, entry.linkname.encode())
            elif entry.isfile():
                files[key] = (stat.S_IFREG | entry.mode, tar.extractfile(entry).read())

files["lesson"] = (0o40755, b"")
for path in [src / "init", src / "bridge.py"]:
    files[path.relative_to(src).as_posix()] = (0o100755, path.read_bytes().replace(b"\r\n", b"\n"))
files["TRAILER!!!"] = (0, b"")

with gzip.open(dest / "root.gz", "wb", compresslevel=3) as out:
    for index, (name, (mode, body)) in enumerate(files.items(), 1):
        filename = name.encode() + b"\0"
        fields = [index, mode, 0, 0, 1, 0, len(body), 0, 0, 0, 0, len(filename), 0]
        for block in (b"070701" + "".join("%08x" % n for n in fields).encode() + filename, body):
            out.write(block + bytes(-len(block) % 4))
