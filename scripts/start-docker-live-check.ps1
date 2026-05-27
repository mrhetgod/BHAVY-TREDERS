param(
  [switch]$StopPort3000Process
)

$ErrorActionPreference = "Stop"

function Write-Step {
  param([string]$Message)
  Write-Host ""
  Write-Host "==> $Message" -ForegroundColor Cyan
}

function Invoke-Native {
  param(
    [Parameter(Mandatory = $true)]
    [string]$FilePath,

    [Parameter(ValueFromRemainingArguments = $true)]
    [string[]]$Arguments
  )

  & $FilePath @Arguments
  if ($LASTEXITCODE -ne 0) {
    throw "$FilePath $($Arguments -join ' ') failed with exit code $LASTEXITCODE"
  }
}

function Assert-Port-Free {
  param([int]$Port)
  $listeners = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue
  if (-not $listeners) {
    return
  }

  foreach ($listener in $listeners) {
    $process = Get-Process -Id $listener.OwningProcess -ErrorAction SilentlyContinue
    if ($Port -eq 3000 -and $StopPort3000Process -and $process) {
      Write-Host "Stopping process $($process.ProcessName) PID $($process.Id) on port 3000"
      Stop-Process -Id $process.Id -Force
      continue
    }

    if ($process -and $process.ProcessName -in @("wslrelay", "com.docker.backend")) {
      Write-Host "Port $Port is already owned by Docker process $($process.ProcessName) PID $($process.Id); continuing."
      continue
    }

    throw "Port $Port is already in use by PID $($listener.OwningProcess) $($process.ProcessName). Stop it or rerun with -StopPort3000Process."
  }
}

Write-Step "Checking Docker engine"
Invoke-Native docker version
Invoke-Native docker compose config --quiet

Write-Step "Checking local ports"
Assert-Port-Free -Port 5432
Assert-Port-Free -Port 4000
Assert-Port-Free -Port 3000

Write-Step "Starting Docker Postgres, Redis, API, and web"
Invoke-Native docker @("compose", "up", "--build", "--detach")

Write-Step "Waiting for services"
Invoke-Native docker compose ps
$deadline = (Get-Date).AddMinutes(5)
do {
  $health = docker inspect bhavy-traders-api --format "{{.State.Health.Status}}" 2>$null
  if ($health -eq "healthy") {
    break
  }
  Start-Sleep -Seconds 5
  Write-Host "API health: $health"
} while ((Get-Date) -lt $deadline)

if ($health -ne "healthy") {
  docker compose logs --tail=120 api
  throw "API container did not become healthy."
}

Write-Step "Seeding Docker database"
Invoke-Native docker compose --profile seed run --rm seed

Write-Step "Checking database counts inside Docker"
$countQuery = @'
select 'users' as table_name, count(*) from "User"
union all select 'products', count(*) from "Product"
union all select 'brands', count(*) from "Brand"
union all select 'categories', count(*) from "Category"
union all select 'orders', count(*) from "Order"
union all select 'invoices', count(*) from "Invoice"
union all select 'leads', count(*) from "Lead";
'@
$countQuery | docker compose exec -T postgres psql -U bhavy_admin -d bhavy_traders
if ($LASTEXITCODE -ne 0) {
  throw "Docker database count check failed with exit code $LASTEXITCODE"
}

Write-Step "Running live API/user/admin checks"
Invoke-Native node .analysis\check-live-system.mjs

Write-Step "Running lint, build, and full test suite"
Invoke-Native npm run lint
Invoke-Native npm run build
Invoke-Native npm test

Write-Step "Live Docker system check complete"
Invoke-Native docker compose ps
