param([string]$Root = (Join-Path $PSScriptRoot '../..'))
$ErrorActionPreference = 'Stop'
$Root = (Resolve-Path -LiteralPath $Root).Path
$forbidden = 'bugs|why|fix|alsoAccept|sourceRef|answerKey|email'
# Positional records, nested property accessors and serialized name attributes.
$dto = '(?is)\b(?:record(?:\s+(?:class|struct))?|class|struct)\s+(?<type>\w+Dto|PlacementAssignment)\b[^;{]*(?:;|\{(?:[^{}]|\{(?<level>)|\}(?<-level>))*(?(level)(?!))\})'
$log = '(?is)\b(?:Log(?:Trace|Debug|Information|Warning|Error|Critical)?|Console\.(?:Error\.)?Write(?:Line)?)\s*\(.*?\)\s*;'
$field = '(?i)\b(?:' + $forbidden + ')\b'
$key = '(?i)(?:["''](?:' + $forbidden + ')["'']|\b(?:' + $forbidden + '))\s*[:=]'

function Assert-Projection([string]$Text, [string]$Pattern, [string]$Path) {
    $Text = [regex]::Replace($Text, '\\u([0-9a-fA-F]{4})', {
        param($escape)
        [char][Convert]::ToInt32($escape.Groups[1].Value, 16)
    })
    if ($Text -match $Pattern) {
        # Never include the source line or a serialized value in diagnostics.
        throw "Forbidden learner field in $Path"
    }
}

$source = Join-Path $Root 'app/src'
$count = 0
foreach ($file in Get-ChildItem -LiteralPath $source -File -Recurse -Filter '*.cs') {
    if ($file.FullName -match '[\\/](bin|obj|private)[\\/]') { continue }
    $text = [IO.File]::ReadAllText($file.FullName)
    foreach ($match in [regex]::Matches($text, $dto)) {
        # The sign-in response and stored reflection are not learner projections.
        $type = $match.Groups['type'].Value
        if ($type -eq 'AuthSessionDto' -and $file.Name -eq 'AuthContracts.cs') { continue }
        if ($type -eq 'ReflectionDto' -and $file.Name -eq 'Reflection.cs') { continue }
        Assert-Projection $match.Value $field $file.Name
        $count++
    }
    foreach ($entry in [regex]::Matches($text, $log)) {
        Assert-Projection $entry.Value $field $file.Name
    }
}

foreach ($directory in 'app','tools/mvp-contract','fixtures','logs') {
    $path = Join-Path $Root $directory
    if (!(Test-Path -LiteralPath $path)) { continue }
    foreach ($file in Get-ChildItem -LiteralPath $path -File -Recurse) {
        if ($file.FullName -match '[\\/](bin|obj|private|node_modules)[\\/]|answer[-_]?key') { continue }
        if ($file.Extension -notmatch '^\.(jsonl?|log|[cm]?[jt]s|cs|ya?ml)$') { continue }
        if ($file.FullName -notmatch 'learner|fixture|[\\/]logs[\\/]|\.log$') { continue }
        $pattern = if ($file.Extension -eq '.log') { $field } else { $key }
        Assert-Projection ([IO.File]::ReadAllText($file.FullName)) $pattern $file.Name
    }
}
if (!$count) { throw 'No learner DTO declarations found' }
Write-Output "PASS learner projection guard ($count DTOs, log calls and fixtures)"
