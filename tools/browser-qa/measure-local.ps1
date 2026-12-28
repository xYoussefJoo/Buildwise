param(
  [string]$ApiOrigin = "http://127.0.0.1:5188",
  [string]$WebOrigin = "http://127.0.0.1:3188",
  [int]$WarmSamples = 5,
  [string]$OutputPath,
  [string]$BuildLabel = "local-production",
  [string]$Commit,
  [string]$RepoRoot = (Join-Path $PSScriptRoot "../..")
)

$ErrorActionPreference = "Stop"
if ($WarmSamples -lt 5) { throw "WarmSamples must be at least 5 for comparable measurements." }

function Measure-Request([string]$Name, [string]$Uri) {
  $watch = [Diagnostics.Stopwatch]::StartNew()
  $status = $null
  $bytes = 0
  $errorText = $null
  try {
    $response = Invoke-WebRequest -Uri $Uri -UseBasicParsing -MaximumRedirection 0 -TimeoutSec 20
    $status = [int]$response.StatusCode
    if ($response.RawContentLength -ge 0) { $bytes = [int64]$response.RawContentLength }
    elseif ($response.Content) { $bytes = [Text.Encoding]::UTF8.GetByteCount([string]$response.Content) }
  } catch {
    $response = $_.Exception.Response
    if ($null -ne $response) {
      try { $status = [int]$response.StatusCode } catch { }
      try {
        if ($response.Content -and $response.Content.Headers.ContentLength) {
          $bytes = [int64]$response.Content.Headers.ContentLength
        }
      } catch { }
    }
    $errorText = $_.Exception.Message
  } finally {
    $watch.Stop()
  }
  [pscustomobject]@{
    name = $Name
    uri = $Uri
    status = $status
    elapsedMs = [Math]::Round($watch.Elapsed.TotalMilliseconds, 2)
    responseBytes = $bytes
    error = $errorText
  }
}

$targets = @(
  @{ name = "catalog"; uri = "$ApiOrigin/api/v1/catalog" },
  @{ name = "clean-code-module"; uri = "$ApiOrigin/api/v1/modules/clean-code" },
  @{ name = "legacy-review-module"; uri = "$ApiOrigin/api/v1/modules/how-senior-engineers-review-code" },
  @{ name = "dashboard-route"; uri = "$WebOrigin/app" },
  @{ name = "clean-code-route"; uri = "$WebOrigin/app/modules/clean-code" }
)

$results = foreach ($target in $targets) {
  $samples = @()
  $samples += Measure-Request "$($target.name)-cold" $target.uri
  for ($index = 1; $index -le $WarmSamples; $index += 1) {
    $samples += Measure-Request "$($target.name)-warm-$index" $target.uri
  }
  $warmTimes = @($samples | Select-Object -Skip 1 | ForEach-Object { [double]$_.elapsedMs } | Sort-Object)
  $median = $warmTimes[[int][Math]::Floor($warmTimes.Count / 2)]
  [pscustomobject]@{
    endpoint = $target.name
    cold = $samples[0]
    warm = @($samples | Select-Object -Skip 1)
    warmMedianMs = $median
    warmResponseBytes = [int64]$samples[-1].responseBytes
  }
}

$report = [pscustomobject]@{
  capturedAtUtc = [DateTime]::UtcNow.ToString("o")
  buildLabel = $BuildLabel
  commit = $Commit
  worktreeDirty = $null
  powershellVersion = $PSVersionTable.PSVersion.ToString()
  operatingSystem = [Environment]::OSVersion.VersionString
  apiOrigin = $ApiOrigin
  webOrigin = $WebOrigin
  warmSamples = $WarmSamples
  note = "Local HTTP response timings; these measure cold process-cache and repeated warm requests, not user-perceived UI navigation. Route responses may reflect unauthenticated redirects. The browser journey reports dashboard-to-lesson timing, response counts/bytes, duplicates and layout shift when authenticated."
  measurements = @($results)
}

if (-not $Commit) {
  try { $report.commit = (& git -C $RepoRoot rev-parse HEAD 2>$null | Select-Object -First 1).Trim() }
  catch { $report.commit = "unknown" }
}
try {
  $gitStatus = @(& git -C $RepoRoot status --porcelain 2>$null)
  $report.worktreeDirty = $gitStatus.Count -gt 0
} catch { $report.worktreeDirty = $null }
$json = $report | ConvertTo-Json -Depth 8
if ($OutputPath) {
  $parent = Split-Path -Parent $OutputPath
  if ($parent -and -not (Test-Path -LiteralPath $parent)) { New-Item -ItemType Directory -Path $parent | Out-Null }
  Set-Content -LiteralPath $OutputPath -Value $json -Encoding UTF8
}
$json
