"""Public metadata for offline Store searches. Only guest apk installs packages."""
import gzip
import io
import json
from pathlib import Path
import re
import tarfile
import urllib.request

dest = Path("cache/server/catalog.json")
dest.parent.mkdir(exist_ok=True, parents=True)
rows = []
for repo in ("main", "community"):
    url = f"https://dl-cdn.alpinelinux.org/alpine/v3.25/{repo}/x86_64/APKINDEX.tar.gz"
    with urllib.request.urlopen(url, timeout=45) as response:
        raw = gzip.decompress(response.read())
    with tarfile.open(fileobj=io.BytesIO(raw), ignore_zeros=True) as archive:
        index = archive.extractfile("APKINDEX").read().decode("utf8", "replace")
    for entry in index.split("\n\n"):
        item = {line[0]:line[2:] for line in entry.splitlines() if line[1:2]==":"}
        if re.fullmatch(r"[a-z0-9][a-z0-9+._-]{0,75}", item.get("P","")):
            rows.append([item["P"],item.get("T","")[:220],item["V"],int(item.get("I",0)),repo])
if len(rows) < 1000:
    raise ValueError("Incomplete Alpine index")
tmp = dest.with_suffix(".tmp")
tmp.write_text(json.dumps(rows, separators=(",",":")), encoding="utf8")
tmp.replace(dest)
print("Indexed",len(rows),"Alpine packages")

