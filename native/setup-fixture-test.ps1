# Exercise setup and repeat setup in a new, private checkout. No shortcuts.
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
Set-Location -LiteralPath $root
$fixture = Join-Path (Join-Path $root 'cache') ('setup-lab-' + [Guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $fixture | Out-Null
$archive = Join-Path $fixture 'source.zip'
& git archive --format=zip "--output=$archive" HEAD
if ($LASTEXITCODE -ne 0) { throw 'Could not archive committed source.' }
& (Join-Path $env:WINDIR 'System32/tar.exe') -xf $archive -C $fixture
if ($LASTEXITCODE -ne 0) { throw 'Could not extract source.' }
foreach ($path in @('node_modules', 'cache/server', 'cache/qemu')) {
    & robocopy (Join-Path $root $path) (Join-Path $fixture $path) /E /XJ /NFL /NDL /NJH /NJS /NP | Out-Null
    if ($LASTEXITCODE -ge 8) { throw "Could not prepare $path ($LASTEXITCODE)." }
}
# Only guest inputs explicitly named in the pinned manifest are copied.
foreach ($line in Get-Content (Join-Path $root 'guest/downloads.sha256')) {
    if ($line -match '^\S+\s+(\S+)$') {
        $name = $Matches[1]
        $source = Join-Path (Join-Path $root 'cache') $name
        if (Test-Path -LiteralPath $source -PathType Leaf) {
            Copy-Item -LiteralPath $source -Destination (Join-Path (Join-Path $fixture 'cache') $name)
        }
    }
}
$personal = Join-Path $fixture 'cache/personal'
$drives = Join-Path $fixture 'cache/drives'
New-Item -ItemType Directory -Path $personal, $drives -Force | Out-Null
Set-Content -LiteralPath (Join-Path $personal 'sentinel.txt') -Value 'study data'
Set-Content -LiteralPath (Join-Path $drives 'sentinel.txt') -Value 'drive data'
Push-Location -LiteralPath $fixture
try {
    foreach ($round in @('first install', 'update')) {
        Write-Host "Testing $round in $fixture"
        & cmd.exe /d /c '"Install Orbit.cmd" --no-shortcuts'
        if ($LASTEXITCODE -ne 0) { throw "$round failed ($LASTEXITCODE)." }
        if (-not (Test-Path -LiteralPath 'cache/desktop/Orbit.exe')) { throw 'Desktop executable missing.' }
        if ((Get-Content -Raw 'cache/personal/sentinel.txt').Trim() -ne 'study data') { throw 'Personal data changed.' }
        if ((Get-Content -Raw 'cache/drives/sentinel.txt').Trim() -ne 'drive data') { throw 'Drive data changed.' }
    }
    & node.exe native/verify.mjs --gui
    if ($LASTEXITCODE -ne 0) { throw "Installed graphical guest test failed ($LASTEXITCODE)." }
} finally { Pop-Location }
Write-Host "Setup and update fixture passed; retained at $fixture"
