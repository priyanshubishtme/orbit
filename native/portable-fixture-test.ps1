# Local integration fixture only: this is not an installer or release bundle.
# A fresh ignored folder prevents the test from touching the user's workspace.
$ErrorActionPreference = 'Stop'
if (-not [Environment]::Is64BitOperatingSystem) { throw 'Requires x64 Windows.' }
$root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
Set-Location -LiteralPath $root
$fixture = Join-Path (Join-Path $root 'cache') ('portable-lab-' + [Guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $fixture | Out-Null
$archive = Join-Path $fixture 'tracked.zip'
& git archive --format=zip "--output=$archive" HEAD
if ($LASTEXITCODE -ne 0) { throw 'Could not archive tracked source.' }
& (Join-Path $env:WINDIR 'System32/tar.exe') -xf $archive -C $fixture
if ($LASTEXITCODE -ne 0) { throw 'Could not extract tracked source.' }
foreach ($path in @('runtime', 'cache/server', 'cache/desktop')) {
    New-Item -ItemType Directory -Path (Join-Path $fixture $path) -Force | Out-Null
}
Copy-Item -LiteralPath (Get-Command node.exe).Source -Destination (Join-Path $fixture 'runtime/node.exe')
foreach ($path in @('node_modules', 'dist', 'cache/qemu')) {
    & robocopy (Join-Path $root $path) (Join-Path $fixture $path) /E /XJ /NFL /NDL /NJH /NJS /NP | Out-Null
    if ($LASTEXITCODE -ge 8) { throw "Failed to copy $path ($LASTEXITCODE)." }
}
foreach ($name in @('vmlinuz-virt', 'lean.gz', 'root-v2.gz', 'catalog.json')) {
    Copy-Item -LiteralPath (Join-Path (Join-Path $root 'cache/server') $name) -Destination (Join-Path (Join-Path $fixture 'cache/server') $name)
}
Write-Host "Testing private runtime and graphical guest in $fixture"
Push-Location -LiteralPath $fixture
try {
    # Restrict PATH so an installed Node or QEMU cannot silently satisfy the test.
    $env:PATH = Join-Path $env:WINDIR 'System32'
    Remove-Item Env:QEMU -ErrorAction SilentlyContinue
    & (Join-Path $fixture 'runtime/node.exe') 'native/verify.mjs' '--gui'
    if ($LASTEXITCODE -ne 0) { throw "Graphical guest test failed ($LASTEXITCODE)." }
} finally { Pop-Location }
Write-Host 'Private Node and QEMU graphical fixture passed. The folder is retained in cache.'
