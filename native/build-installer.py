"""Build experimental online installer EXEs from a clean Windows checkout.

The generated EXEs remain in ignored cache/. They include verified Node,
Python, 7-Zip and 7-Zip source archives, plus the committed Orbit source.
QEMU, guest packages, npm packages and WebView2 (if missing) are fetched by
setup. The builder does not use personal files or generated guest assets.
"""
import hashlib
import os
from pathlib import Path
import subprocess
import sys
import urllib.request

root = Path(__file__).resolve().parent.parent
os.chdir(root)
if sys.platform != 'win32':
    sys.exit('Build the installer on 64-bit Windows.')
if subprocess.check_output(['git', 'status', '--porcelain'], text=True).strip():
    sys.exit('Commit changes before building the installer.')

inputs = root / 'cache' / 'installer-inputs'
inputs.mkdir(parents=True, exist_ok=True)
artifacts = [
    ('node.zip', 'https://nodejs.org/dist/v24.12.0/node-v24.12.0-win-x64.zip', '9c125f61ae947b52e779095830f9cac267846a043ef7192183c84016aaad2812'),
    ('python.zip', 'https://www.python.org/ftp/python/3.13.13/python-3.13.13-embed-amd64.zip', '8766a8775746235e23cf5aee5027ab1060bb981d93110577adcf3508aa0cbd55'),
    ('seven.exe', 'https://github.com/ip7z/7zip/releases/download/26.06/7z2606-x64.exe', '9b697f65ecc2d9b0152f5ee96d72dde522a7827690349d9307935dacf40f42ec'),
    ('seven-source.7z', 'https://github.com/ip7z/7zip/releases/download/26.06/7z2606-src.7z', 'e0364d39e8208557d939472c9a12d02ed1c12f45ca402e3b408bcaa63b36dd93'),
]
for name, url, expected in artifacts:
    path = inputs / name
    if not path.exists():
        print('Downloading', name, flush=True)
        request = urllib.request.Request(url, headers={'User-Agent': 'Orbit-installer-builder'})
        temporary = path.with_suffix(path.suffix + '.part')
        with urllib.request.urlopen(request, timeout=120) as response, temporary.open('wb') as output:
            while chunk := response.read(1024 * 1024):
                output.write(chunk)
        temporary.replace(path)
    digest = hashlib.sha256(path.read_bytes()).hexdigest()
    if digest != expected:
        sys.exit('Checksum mismatch: ' + str(path))

source = inputs / 'source.zip'
subprocess.run(['git', 'archive', '--format=zip', '--prefix=orbit/', '--output=' + str(source), 'HEAD'], check=True)
(inputs / 'source.sha256').write_text(hashlib.sha256(source.read_bytes()).hexdigest() + '\n', encoding='ascii')
(root / 'cache' / 'desktop').mkdir(parents=True, exist_ok=True)
subprocess.run(['node', 'native/icon.mjs'], check=True)
compiler = Path(os.environ['WINDIR']) / 'Microsoft.NET/Framework64/v4.0.30319/csc.exe'
for test in (True, False):
    output = root / 'cache' / ('OrbitSetup-test.exe' if test else 'OrbitSetup-experimental.exe')
    args = [str(compiler), '/nologo', '/target:winexe', '/platform:x64', '/optimize+',
            '/r:System.Windows.Forms.dll', '/r:System.Drawing.dll', '/win32icon:' + str(root / 'cache/desktop/Orbit.ico'),
            '/win32manifest:' + str(root / 'native/app.manifest'), '/out:' + str(output)]
    if test:
        args.append('/define:TEST')
    for name in ['source.zip', 'source.sha256', 'node.zip', 'python.zip', 'seven.exe', 'seven-source.7z']:
        args.append('/resource:' + str(inputs / name) + ',Orbit.' + name)
    args.extend(['/resource:' + str(root / 'native/one-click.ps1') + ',Orbit.one-click.ps1', str(root / 'native/Installer.cs')])
    subprocess.run(args, check=True)
    print('Built experimental installer', output, flush=True)
