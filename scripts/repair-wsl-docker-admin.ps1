$ErrorActionPreference = "Continue"

$root = Split-Path -Parent $PSScriptRoot
$reportDir = Join-Path $root "reports"
New-Item -ItemType Directory -Force -Path $reportDir | Out-Null
$logPath = Join-Path $reportDir ("wsl-docker-repair-" + (Get-Date -Format "yyyyMMdd-HHmmss") + ".log")

function Write-RepairLog {
  param([string]$Message)
  $line = "$(Get-Date -Format o) $Message"
  Write-Host $line
  Add-Content -LiteralPath $logPath -Value $line
}

Write-RepairLog "Starting WSL/Docker Windows feature repair."
$principal = New-Object Security.Principal.WindowsPrincipal([Security.Principal.WindowsIdentity]::GetCurrent())
Write-RepairLog "Running as admin: $($principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator))"

$features = @(
  "Microsoft-Windows-Subsystem-Linux",
  "VirtualMachinePlatform"
)

foreach ($feature in $features) {
  Write-RepairLog "Enabling feature: $feature"
  dism.exe /online /enable-feature /featurename:$feature /all /norestart 2>&1 | ForEach-Object { Write-RepairLog $_ }
}

Write-RepairLog "Setting WSL default version to 2."
wsl.exe --set-default-version 2 2>&1 | ForEach-Object { Write-RepairLog $_ }

Write-RepairLog "Setting hypervisor launch type to auto."
bcdedit.exe /set hypervisorlaunchtype auto 2>&1 | ForEach-Object { Write-RepairLog $_ }

Write-RepairLog "Checking feature state after repair attempt."
foreach ($feature in $features) {
  Get-WindowsOptionalFeature -Online -FeatureName $feature 2>&1 | Out-String | ForEach-Object { Write-RepairLog $_ }
}

Write-RepairLog "Repair commands finished. Reboot Windows before running Docker live checks."
Write-Host ""
Write-Host "Repair finished. Please reboot Windows, then run scripts\\start-docker-live-check.ps1." -ForegroundColor Green
Write-Host "Log: $logPath"
Read-Host "Press Enter to close"
