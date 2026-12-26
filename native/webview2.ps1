param([switch]$CheckOnly)

# Microsoft's documented Evergreen Runtime registry locations and bootstrapper.
function Get-OrbitWebViewVersion {
    $client = '{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}'
    foreach ($key in @(
        "HKLM:\SOFTWARE\WOW6432Node\Microsoft\EdgeUpdate\Clients\$client",
        "HKCU:\Software\Microsoft\EdgeUpdate\Clients\$client"
    )) {
        $value = (Get-ItemProperty -LiteralPath $key -Name pv -ErrorAction SilentlyContinue).pv
        $version = $null
        if ($value -and [version]::TryParse($value, [ref]$version) -and $version -gt [version]'0.0.0.0') {
            return $version.ToString()
        }
    }
    return $null
}

function Install-OrbitWebView {
    $version = Get-OrbitWebViewVersion
    if ($version) { Write-Host "WebView2 Runtime detected: $version"; return }
    $dir = Join-Path ([IO.Path]::GetTempPath()) ('orbit-webview-' + [Guid]::NewGuid().ToString('N'))
    New-Item -ItemType Directory -Path $dir | Out-Null
    $installer = Join-Path $dir 'MicrosoftEdgeWebview2Setup.exe'
    try {
        Write-Host 'WebView2 is missing. Downloading the Microsoft bootstrapper...'
        Invoke-WebRequest -UseBasicParsing -Uri 'https://go.microsoft.com/fwlink/p/?LinkId=2124703' -OutFile $installer
        $signature = Get-AuthenticodeSignature -LiteralPath $installer
        if ($signature.Status -ne 'Valid' -or $signature.SignerCertificate.Subject -notmatch '(?:^|,\s*)CN=Microsoft Corporation(?:,|$)') {
            throw 'The WebView2 bootstrapper is not signed by Microsoft or its signature is invalid.'
        }
        $process = Start-Process -FilePath $installer -ArgumentList '/silent', '/install' -Wait -PassThru -WindowStyle Hidden
        if ($process.ExitCode -ne 0) { throw "WebView2 installation failed (exit $($process.ExitCode))." }
        $version = Get-OrbitWebViewVersion
        if (-not $version) { throw 'WebView2 installation returned success, but the runtime was not detected.' }
        Write-Host "WebView2 Runtime ready: $version"
    } finally {
        Remove-Item -LiteralPath $dir -Recurse -Force -ErrorAction SilentlyContinue
    }
}

if ($MyInvocation.InvocationName -ne '.') {
    $ErrorActionPreference = 'Stop'
    try {
        if ($CheckOnly) {
            $version = Get-OrbitWebViewVersion
            if (-not $version) { exit 1 }
            Write-Output $version
        } else { Install-OrbitWebView }
    } catch {
        Write-Error $_.Exception.Message
        exit 1
    }
}
