param(
  [string]$ApiProject = "app/src/Api/Buildwise.Api.csproj",
  [string]$WebDirectory = "app/src/Web",
  [switch]$Production
)

$ErrorActionPreference = "Stop"
$repo = (Resolve-Path (Join-Path $PSScriptRoot "../..")).Path
$webRoot = Join-Path $repo $WebDirectory
$nextCli = Join-Path $webRoot "node_modules/next/dist/bin/next"
if (-not (Test-Path -LiteralPath $nextCli)) {
  throw "Next.js CLI was not found at $nextCli. Run npm install in $WebDirectory first."
}

$apiProjectPath = Join-Path $repo $ApiProject
$apiAssemblyName = [IO.Path]::GetFileNameWithoutExtension($apiProjectPath)
$apiConfiguration = if ($Production) { "Release" } else { "Debug" }
$apiDll = Join-Path (Split-Path -Parent $apiProjectPath) "bin/$apiConfiguration/net10.0/$apiAssemblyName.dll"
if (-not (Test-Path -LiteralPath $apiDll)) {
  throw "$apiConfiguration API output is missing at $apiDll. Build $ApiProject in $apiConfiguration configuration (--no-restore) first."
}

$session = "bw15-" + [Guid]::NewGuid().ToString("N").Substring(0, 8)
$runId = [Guid]::NewGuid().ToString("N")
$run = Join-Path ([IO.Path]::GetTempPath()) ("buildwise-bw15-" + [Guid]::NewGuid().ToString("N"))
$pwOut = Join-Path $run "playwright-out"
$pwProfile = Join-Path $run "playwright-profile"
$pwConfig = Join-Path $run "pw-config.json"
New-Item -ItemType Directory -Path $run, $pwOut, $pwProfile | Out-Null

$db = Join-Path $run "journey.sqlite"
$journey = Join-Path $run "journey.js"
$apiLog = Join-Path $run "api.log"
$apiErrorLog = Join-Path $run "api-error.log"
$webLog = Join-Path $run "web.log"
$webErrorLog = Join-Path $run "web-error.log"
$apiProcess = $null
$webProcess = $null
$ownedProcessIds = New-Object System.Collections.Generic.List[int]

$managedEnvironment = @(
  "BUILDWISE_DB_PATH",
  "BUILDWISE_API_ORIGIN",
  "BUILDWISE_WEB_ORIGIN",
  "PLAYWRIGHT_OUTPUT_DIR",
  "BUILDWISE_TEST_LINK_SINK",
  "BUILDWISE_TEST_INVITES",
  "BUILDWISE_ENABLE_TEST_LINKS",
  "BUILDWISE_TEST_ADMINS",
  "BUILDWISE_TEST_REVIEWERS"
)
$savedEnvironment = @{}

function Get-ExcludedTcpPorts {
  $ranges = @()
  try {
    $lines = & netsh int ipv4 show excludedportrange protocol=tcp 2>$null
    foreach ($line in $lines) {
      if ($line -match '^\s*(\d+)\s+(\d+)') {
        $ranges += [pscustomobject]@{ Start = [int]$matches[1]; End = [int]$matches[2] }
      }
    }
  } catch { }
  return $ranges
}

function Test-PortInRanges([int]$Port, $Ranges) {
  foreach ($range in $Ranges) {
    if ($Port -ge $range.Start -and $Port -le $range.End) { return $true }
  }
  return $false
}

function Get-FreeIsolatedPort([int]$PreferredStart, [int[]]$ExcludePorts = @()) {
  $occupied = @{}
  foreach ($conn in @(Get-NetTCPConnection -State Listen -ErrorAction SilentlyContinue)) {
    $occupied[[int]$conn.LocalPort] = $true
  }
  $excludedRanges = Get-ExcludedTcpPorts
  for ($candidate = $PreferredStart; $candidate -lt ($PreferredStart + 500); $candidate += 1) {
    if ($ExcludePorts -contains $candidate) { continue }
    if ($occupied.ContainsKey($candidate)) { continue }
    if (Test-PortInRanges $candidate $excludedRanges) { continue }
    $listener = $null
    try {
      $listener = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback, $candidate)
      $listener.Start()
      return $candidate
    } catch {
      continue
    } finally {
      if ($null -ne $listener) {
        try { $listener.Stop() } catch { }
      }
    }
  }
  throw "Could not find a free isolated TCP port starting at $PreferredStart."
}

function Wait-Http([string]$Url, [string]$Label, [System.Diagnostics.Process]$Process) {
  $deadline = [DateTime]::UtcNow.AddSeconds(90)
  while ([DateTime]::UtcNow -lt $deadline) {
    if ($Process -and $Process.HasExited) {
      throw "$Label exited early with code $($Process.ExitCode). See sanitized service log in $run."
    }
    try {
      $response = Invoke-WebRequest -Uri $Url -UseBasicParsing -TimeoutSec 2
      if ($response.StatusCode -ge 200 -and $response.StatusCode -lt 500) { return }
    } catch { }
    Start-Sleep -Milliseconds 250
  }
  throw "$Label did not become ready. See sanitized service log in $run."
}

function Stop-OwnedProcess([int]$ProcessId) {
  try {
    $proc = Get-Process -Id $ProcessId -ErrorAction SilentlyContinue
    if ($proc -and -not $proc.HasExited) {
      Stop-Process -Id $ProcessId -Force -ErrorAction SilentlyContinue
      $null = $proc.WaitForExit(3000)
    }
  } catch { }
}

try {
  $apiPort = Get-FreeIsolatedPort 5188
  $webPort = Get-FreeIsolatedPort 3188 @($apiPort)
  $base = "http://127.0.0.1:$webPort"
  $api = "http://127.0.0.1:$apiPort"
  $webOrigin = $base

  foreach ($name in $managedEnvironment) {
    $savedEnvironment[$name] = [Environment]::GetEnvironmentVariable($name, "Process")
    Remove-Item "Env:$name" -ErrorAction SilentlyContinue
  }
  $env:BUILDWISE_DB_PATH = $db
  $env:BUILDWISE_API_ORIGIN = $api
  $env:BUILDWISE_WEB_ORIGIN = $webOrigin
  $env:PLAYWRIGHT_OUTPUT_DIR = $pwOut

  $apiArguments = @("exec", "`"$apiDll`"", "--urls", $api)
  $webCommand = if ($Production) { "start" } else { "dev" }
  $webArguments = @("`"$nextCli`"", $webCommand, "--hostname", "127.0.0.1", "--port", "$webPort")

  $apiProcess = Start-Process -FilePath "dotnet" -ArgumentList $apiArguments -WorkingDirectory $repo -WindowStyle Hidden -PassThru -RedirectStandardOutput $apiLog -RedirectStandardError $apiErrorLog
  $ownedProcessIds.Add($apiProcess.Id)
  Wait-Http "$api/health" "API" $apiProcess

  $databaseDeadline = [DateTime]::UtcNow.AddSeconds(15)
  while (-not (Test-Path -LiteralPath $db) -and [DateTime]::UtcNow -lt $databaseDeadline) {
    Start-Sleep -Milliseconds 100
  }
  if (-not (Test-Path -LiteralPath $db)) { throw "API did not create the isolated database. See sanitized service log in $run." }

  $webProcess = Start-Process -FilePath "node" -ArgumentList $webArguments -WorkingDirectory $webRoot -WindowStyle Hidden -PassThru -RedirectStandardOutput $webLog -RedirectStandardError $webErrorLog
  $ownedProcessIds.Add($webProcess.Id)
  Wait-Http $base "Web app" $webProcess

  $source = Get-Content -LiteralPath (Join-Path $PSScriptRoot "flow.template.js") -Raw
  $source = $source.Replace("@@BASE@@", $base).Replace("@@RUN_ID@@", $runId)
  Set-Content -LiteralPath $journey -Value $source -NoNewline
  Remove-Variable source -ErrorAction SilentlyContinue

  $configJson = @{
    outputDir = $pwOut
  } | ConvertTo-Json -Depth 4
  Set-Content -LiteralPath $pwConfig -Value $configJson -Encoding UTF8

  $cli = (Get-Command playwright-cli).Source
  Push-Location $run
  try {
    & $cli "-s=$session" open "$base/sign-in" --config $pwConfig --profile $pwProfile
    if ($LASTEXITCODE -ne 0) { throw "Playwright CLI could not open the local sign-in page." }
    $result = & $cli "-s=$session" run-code --filename $journey
    $exitCode = $LASTEXITCODE
    $result | Write-Output
    $output = $result -join "`n"
    $report = $null
    if ($output -match '(?ms)^### Result\s*(\{.*?\})\s*(?=^### |\z)') {
      $report = $Matches[1] | ConvertFrom-Json
    }
    if ($exitCode -ne 0 -or $output -match '(?m)^### Error' -or $report.passed -isnot [bool] -or !$report.passed) {
      throw "BW-015 browser journey failed. See screenshots/artifacts in $run and sanitized service logs."
    }
    & $cli "-s=$session" close | Out-Null
  } finally { Pop-Location }

  $mode = if ($Production) { "production" } else { "development" }
  Write-Output "BW-015 PASS ($mode) [API=$apiPort Web=$webPort]. Artifacts: $run"
} catch {
  Write-Error $_.Exception.Message
  if (Test-Path $apiLog) { Write-Output "API log: $apiLog" }
  if (Test-Path $apiErrorLog) { Write-Output "API error log: $apiErrorLog" }
  if (Test-Path $webLog) { Write-Output "Web log: $webLog" }
  if (Test-Path $webErrorLog) { Write-Output "Web error log: $webErrorLog" }
  throw
} finally {
  try { & (Get-Command playwright-cli).Source "-s=$session" close | Out-Null } catch { }
  Remove-Item -LiteralPath $journey -Force -ErrorAction SilentlyContinue
  foreach ($ownedId in $ownedProcessIds) {
    Stop-OwnedProcess $ownedId
  }
  foreach ($name in $managedEnvironment) {
    Remove-Item "Env:$name" -ErrorAction SilentlyContinue
    if ($null -ne $savedEnvironment[$name]) {
      [Environment]::SetEnvironmentVariable($name, $savedEnvironment[$name], "Process")
    }
  }
}
