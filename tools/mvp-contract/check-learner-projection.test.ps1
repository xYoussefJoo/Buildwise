$ErrorActionPreference = 'Stop'
$guard = Join-Path $PSScriptRoot 'check-learner-projection.ps1'
$root = Join-Path ([IO.Path]::GetTempPath()) ([Guid]::NewGuid().ToString())
$source = Join-Path $root 'app/src/Application'
$fixtures = Join-Path $root 'app/tests/fixtures'
New-Item -ItemType Directory -Path $source,$fixtures | Out-Null
$contract = Join-Path $source 'Contracts.cs'
$fixture = Join-Path $fixtures 'learner.json'

function Assert-Rejected([string]$Path, [string]$Sample) {
    Set-Content -LiteralPath $Path -Value $Sample
    try { & $guard -Root $root | Out-Null }
    catch {
        if ($_.Exception.Message -like 'Forbidden learner field*') { return }
        throw
    }
    finally { Clear-Content -LiteralPath $Path }
    throw 'Privacy guard accepted a forbidden field'
}

try {
    Set-Content $contract 'public record ResultDto(string Status, int Caught);'
    Set-Content $fixture '{"title":"fix bugs","files":[]}'
    & $guard -Root $root | Out-Null
    foreach ($field in 'bugs','Why','FIX','alsoAccept','sourceRef','answerKey','email') {
        Assert-Rejected $contract "public record ResultDto(string Status, string $field);"
        Assert-Rejected $fixture ('{"files":[{"' + $field + '":"sample"}]}')
    }
    Assert-Rejected $contract 'public class LearnerDto { public int Id { get; } public string Email { get; } }'
    Assert-Rejected $contract 'logger.LogInformation("Got {Email}", member.Email);'
    Assert-Rejected $contract 'record LearnerDto([property: JsonPropertyName("answerKey")] string Value);'
    Assert-Rejected $fixture '{"\u0065mail":"sample"}'
    $log = Join-Path $fixtures 'learner.log'
    Assert-Rejected $log 'Logging {Email}'
    Write-Output 'PASS static learner guard positive and negative controls'
}
finally {
    Remove-Item -LiteralPath $contract,$fixture,"$fixtures/learner.log" -ErrorAction SilentlyContinue
    foreach ($folder in $fixtures,$source,"$root/app/src","$root/app/tests","$root/app",$root) {
        [IO.Directory]::Delete($folder)
    }
}
