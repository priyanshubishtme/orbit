"""Build a transient Linux teaching image without mount privileges."""
from pathlib import Path
import subprocess, gzip, hashlib, stat, tarfile, sys, urllib.request

lite = "--lite" in sys.argv
if not lite:
    subprocess.run([sys.executable, __file__, sys.argv[1], "--lite"], check=True)
image = "lean.gz" if lite else "root-v2.gz"
src = Path(__file__).parent
dest = Path(sys.argv[1])
dest.mkdir(exist_ok=True, parents=True)
base = "https://dl-cdn.alpinelinux.org/alpine/v3.25/"
files = {}
bundled = set()

inputs = (src / "server.sha256").read_text().splitlines() + ([] if lite else (src / "graphics.sha256").read_text().splitlines())
for i,line in enumerate(inputs):
    pct = (53 if lite else 62) + int((7 if lite else 20)*i/len(inputs))
    print(f"ORBIT_PROGRESS {pct} {'Base Linux' if lite else 'Linux desktop'} - package {i+1} of {len(inputs)}",flush=True)
    digest, relative = line.split()
    name = relative.split("/")[-1]
    path = dest / name
    if not path.exists():
        sub = "main/x86_64/" if name.endswith(".apk") else "releases/x86_64/"
        if name in ("vmlinuz-virt", "initramfs-virt"):
            sub += "netboot/"
        path.write_bytes(urllib.request.urlopen(base + (relative if "/" in relative else sub + name), timeout=90).read())
    if hashlib.sha256(path.read_bytes()).hexdigest() != digest:
        sys.exit("Review updated upstream release before repinning " + name)
    if name == "vmlinuz-virt":
        continue
    if name == "initramfs-virt":
        # Extract matching guest drivers from the pinned newc archive.
        drivers = {"e1000.ko","virtio_blk.ko", "fat.ko", "vfat.ko", "nls_cp437.ko", "nls_iso8859-1.ko"}
        raw = gzip.decompress(path.read_bytes())
        i = 0
        files["drivers"] = (0o40755, b"")
        while raw[i:i+6] == b"070701":
            size = int(raw[i+54:i+62], 16)
            length = int(raw[i+94:i+102], 16)
            key = raw[i+110:i+109+length].decode().split("/")[-1]
            start = (i+110+length+3) & ~3
            i = (start+size+3) & ~3
            if key in drivers:
                files["drivers/"+key] = (0o100644, raw[start:start+size])
                drivers.remove(key)
        if drivers:
            sys.exit("Missing guest modules " + str(drivers))
        continue
    with tarfile.open(path, ignore_zeros=True) as tar:
        for entry in tar:
            key = entry.name.removeprefix("./")
            if key == ".PKGINFO":
                for field in tar.extractfile(entry).read().decode().splitlines():
                    if field.startswith("pkgname = "):
                        bundled.add(field.split(" = ",1)[1])
            if not key or key.startswith((".", "/")) or ".." in Path(key).parts:
                continue
            if entry.isdir():
                files[key] = (stat.S_IFDIR | entry.mode, b"")
            elif entry.issym():
                files[key] = (stat.S_IFLNK | 0o777, entry.linkname.encode())
            elif entry.isfile() or entry.islnk():
                files[key] = (stat.S_IFREG | entry.mode, tar.extractfile(entry).read())

bundled.update(line[2:] for line in files["lib/apk/db/installed"][1].decode().splitlines() if line.startswith("P:"))
files["etc/orbit-base"]=(0o100644, ("\n".join(sorted(bundled))+"\n").encode())
files["lesson"] = (0o40755, b"")
for path in [src / "init", src / "bridge.py",src/"display.py"]:
    files[path.relative_to(src).as_posix()] = (0o100755, path.read_bytes().replace(b"\r\n", b"\n"))
files["init"]=(0o100755,files["init"][1].replace(b'cd /home/student', (src/'server-init').read_text().encode()+b'\ncd /home/student'))
files["TRAILER!!!"] = (0, b"")

with gzip.open(dest / (image+".tmp"), "wb", compresslevel=2) as out:
    for index, (name, (mode, body)) in enumerate(files.items(), 1):
        filename = name.encode() + b"\0"
        fields = [index, mode, 0, 0, 1, 0, len(body), 0, 0, 0, 0, len(filename), 0]
        for block in (b"070701" + "".join("%08x" % n for n in fields).encode() + filename, body):
            out.write(block + bytes(-len(block) % 4))

(dest / (image+".tmp")).replace(dest / image)
