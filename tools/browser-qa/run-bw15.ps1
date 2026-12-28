param(
  [string]$ApiProject = "app/src/Api/Buildwise.Api.csproj",
  [string]$WebDirectory = "app/src/Web"
)

$ErrorActionPreference = "Stop"
$repo = (Resolve-Path (Join-Path $PSScriptRoot "../..")).Path
$apiPort = 5188
$webPort = 3188
$base = "http://127.0.0.1:$webPort"
$api = "http://127.0.0.1:$apiPort"
$session = "bw15-" + [Guid]::NewGuid().ToString("N").Substring(0, 8)
$run = Join-Path ([IO.Path]::GetTempPath()) ("buildwise-bw15-" + [Guid]::NewGuid().ToString("N"))
New-Item -ItemType Directory -Path $run | Out-Null
$db = Join-Path $run "journey.sqlite"
$sink = Join-Path $run "test-link.txt"
$journey = Join-Path $run "journey.js"
$apiLog = Join-Path $run "api.log"
$apiErrorLog = Join-Path $run "api-error.log"
$webLog = Join-Path $run "web.log"
$webErrorLog = Join-Path $run "web-error.log"
$apiProcess = $null
$webProcess = $null

function Assert-PortFree([int]$Port) {
  $listeners = @(Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue)
  if ($listeners.Count -gt 0) { throw "Port $Port is already in use; refusing to attach to an existing service." }
}

function Wait-Http([string]$Url, [string]$Label) {
  $deadline = [DateTime]::UtcNow.AddSeconds(90)
  while ([DateTime]::UtcNow -lt $deadline) {
    try {
      $response = Invoke-WebRequest -Uri $Url -UseBasicParsing -TimeoutSec 2
      if ($response.StatusCode -ge 200 -and $response.StatusCode -lt 500) { return }
    } catch { }
    Start-Sleep -Milliseconds 250
  }
  throw "$Label did not become ready. See sanitized service log in $run."
}

function Request-TestLink([string]$Address) {
  Remove-Item -LiteralPath $sink -Force -ErrorAction SilentlyContinue
  $body = @{ email = $Address } | ConvertTo-Json -Compress
  Invoke-RestMethod -Method Post -Uri "$api/api/v1/auth/request-link" -ContentType "application/json" -Body $body | Out-Null
  $deadline = [DateTime]::UtcNow.AddSeconds(15)
  while ([DateTime]::UtcNow -lt $deadline) {
    if (Test-Path -LiteralPath $sink) {
      $value = (Get-Content -LiteralPath $sink -Raw).Trim()
      if ($value) { return $value }
    }
    Start-Sleep -Milliseconds 100
  }
  throw "Test link was not written to the isolated sink."
}

try {
  Assert-PortFree $apiPort
  Assert-PortFree $webPort
  $env:BUILDWISE_DB_PATH = $db
  $env:BUILDWISE_TEST_LINK_SINK = $sink
  $env:BUILDWISE_TEST_INVITES = "bw15-owner@example.test,bw15-other@example.test"
  $env:BUILDWISE_API_ORIGIN = $api

  $apiProcess = Start-Process -FilePath "dotnet" -ArgumentList @("run", "--project", (Join-Path $repo $ApiProject), "--no-launch-profile", "--urls", $api) -WorkingDirectory $repo -PassThru -RedirectStandardOutput $apiLog -RedirectStandardError $apiErrorLog
  Wait-Http "$api/health" "API"
  $databaseDeadline = [DateTime]::UtcNow.AddSeconds(15)
  while (-not (Test-Path -LiteralPath $db) -and [DateTime]::UtcNow -lt $databaseDeadline) {
    Start-Sleep -Milliseconds 100
  }
  if (-not (Test-Path -LiteralPath $db)) { throw "API did not create the isolated database. See sanitized service log in $run." }

  $webProcess = Start-Process -FilePath "npm.cmd" -ArgumentList @("run", "dev", "--", "--hostname", "127.0.0.1", "--port", "$webPort") -WorkingDirectory (Join-Path $repo $WebDirectory) -PassThru -RedirectStandardOutput $webLog -RedirectStandardError $webErrorLog
  Wait-Http $base "Web app"

  $ownerToken = Request-TestLink "bw15-owner@example.test"
  $otherToken = Request-TestLink "bw15-other@example.test"
  $source = Get-Content -LiteralPath (Join-Path $PSScriptRoot "flow.template.js") -Raw
  $source = $source.Replace("@@BASE@@", $base).Replace("@@OWNER_TOKEN@@", $ownerToken).Replace("@@OTHER_TOKEN@@", $otherToken).Replace("@@RUN@@", $run)
  Set-Content -LiteralPath $journey -Value $source -NoNewline
  Remove-Variable ownerToken, otherToken, source -ErrorAction SilentlyContinue
  Remove-Item -LiteralPath $sink -Force -ErrorAction SilentlyContinue

  $cli = (Get-Command playwright-cli).Source
  Push-Location $run
  try {
    & $cli "-s=$session" open "$base/sign-in"
    if ($LASTEXITCODE -ne 0) { throw "Playwright CLI could not open the local sign-in page." }
    & $cli "-s=$session" run-code --filename $journey
    if ($LASTEXITCODE -ne 0) { throw "BW-015 browser journey failed. See screenshots/artifacts in $run and sanitized service logs." }
    & $cli "-s=$session" close | Out-Null
  } finally { Pop-Location }
  Write-Output "BW-015 PASS. Artifacts: $run"
} catch {
  Write-Error $_.Exception.Message
  if (Test-Path $apiLog) { Write-Output "API log: $apiLog" }
  if (Test-Path $webLog) { Write-Output "Web log: $webLog" }
  throw
} finally {
  try { & (Get-Command playwright-cli).Source "-s=$session" close | Out-Null } catch { }
  Remove-Item -LiteralPath $journey -Force -ErrorAction SilentlyContinue
  if ($apiProcess -and -not $apiProcess.HasExited) { Stop-Process -Id $apiProcess.Id -Force }
  if ($webProcess -and -not $webProcess.HasExited) { Stop-Process -Id $webProcess.Id -Force }
  foreach ($port in @($apiPort, $webPort)) {
    $listeners = @(Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue)
    foreach ($listener in $listeners) { Stop-Process -Id $listener.OwningProcess -Force -ErrorAction SilentlyContinue }
  }
  Remove-Item Env:BUILDWISE_DB_PATH, Env:BUILDWISE_TEST_LINK_SINK, Env:BUILDWISE_TEST_INVITES, Env:BUILDWISE_API_ORIGIN -ErrorAction SilentlyContinue
}
