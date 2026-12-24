# Per-user startup for the local Orbit server. Run from a normal PowerShell session.
param([switch]$Remove, [switch]$Update)
$ErrorActionPreference = 'Stop'
$name = 'Orbit study server'
if ($Remove) {
    Unregister-ScheduledTask -TaskName $name -Confirm:$false
    return
}
$old = Get-ScheduledTask -TaskName $name -ErrorAction SilentlyContinue
if ($old -and !$Update) {
    throw 'An Orbit task already exists. Check Task Scheduler before changing it.'
}
$shell = Join-Path $env:SystemRoot 'System32\WindowsPowerShell\v1.0\powershell.exe'
$previous = '-NoProfile -NonInteractive -WindowStyle Hidden -Command "node.exe server.mjs; exit $LASTEXITCODE"'
$arguments = $previous.Replace('node.exe server.mjs;', 'node.exe server.mjs --sign-in;')
$action = New-ScheduledTaskAction -Execute $shell -Argument $arguments -WorkingDirectory $PSScriptRoot
if ($Update) {
    if (!$old -or $old.Actions.Count -ne 1 -or $old.Actions[0].WorkingDirectory -ne $PSScriptRoot -or
        $old.Principal.RunLevel -ne 'Limited' -or
        !(($old.Actions[0].Execute -eq (Get-Command node.exe).Source -and $old.Actions[0].Arguments -eq 'server.mjs') -or
        ($old.Actions[0].Execute -eq $shell -and $old.Actions[0].Arguments -in @($previous, $arguments)))) {
        throw 'Expected the existing limited Orbit task for this workspace.'
    }
    Set-ScheduledTask -TaskName $name -Action $action
    return
}
$identity = [System.Security.Principal.WindowsIdentity]::GetCurrent().Name
$trigger = New-ScheduledTaskTrigger -AtLogOn -User $identity
$options = New-ScheduledTaskSettingsSet -ExecutionTimeLimit ([TimeSpan]::Zero) -RestartCount 5 -RestartInterval (New-TimeSpan -Minutes 1) -StartWhenAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries
Register-ScheduledTask -TaskName $name -Action $action -Trigger $trigger -Settings $options -User $identity -RunLevel Limited
