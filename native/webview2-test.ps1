$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'webview2.ps1')
$originalTemp = $env:TEMP
$env:TEMP = (Resolve-Path (Join-Path $PSScriptRoot '../cache')).Path
try {
    $script:present = $true
    $script:downloads = 0
    $script:starts = 0
    $script:signature = 'Valid'
    $script:subject = 'CN=Microsoft Corporation, O=Microsoft Corporation, C=US'
    $script:code = 0
    $script:appears = $true
    function Get-OrbitWebViewVersion { if ($script:present) { '120.0.1.0' } }
    function Invoke-WebRequest { param($Uri, $OutFile, [switch]$UseBasicParsing); $script:downloads++; Set-Content -LiteralPath $OutFile -Value 'fixture' }
    function Get-AuthenticodeSignature { param($LiteralPath); [pscustomobject]@{ Status = $script:signature; SignerCertificate = [pscustomobject]@{ Subject = $script:subject } } }
    function Start-Process { param($FilePath, $ArgumentList, [switch]$Wait, [switch]$PassThru, $WindowStyle); $script:starts++; if ($script:appears -and $script:code -eq 0) { $script:present = $true }; [pscustomobject]@{ ExitCode = $script:code } }
    function Expect-Failure([scriptblock]$action) {
        $failed = $false
        try { & $action } catch { $failed = $true }
        if (-not $failed) { throw 'Expected a failure.' }
    }
    Install-OrbitWebView
    if ($script:downloads -ne 0 -or $script:starts -ne 0) { throw 'Existing runtime was reinstalled.' }
    $script:present = $false
    Install-OrbitWebView
    if ($script:downloads -ne 1 -or $script:starts -ne 1 -or -not $script:present) { throw 'Missing runtime was not installed.' }
    $script:present = $false; $script:signature = 'NotSigned'
    Expect-Failure { Install-OrbitWebView }
    if ($script:starts -ne 1) { throw 'An unsigned installer was executed.' }
    $script:signature = 'Valid'; $script:subject = 'CN=Untrusted Publisher'
    Expect-Failure { Install-OrbitWebView }
    if ($script:starts -ne 1) { throw 'An installer from another publisher was executed.' }
    $script:subject = 'CN=Microsoft Corporation, O=Microsoft Corporation'; $script:code = 1
    Expect-Failure { Install-OrbitWebView }
    $script:code = 0; $script:appears = $false
    Expect-Failure { Install-OrbitWebView }
    Write-Host 'WebView2 existing, missing, signature, failed install and missing-after-install paths passed.'
} finally { $env:TEMP = $originalTemp }
