# Generate a developer preview only. Does not publish, change IDE settings or store secrets.
[CmdletBinding()]
param(
    [string] $OutDir = (Join-Path ([Environment]::GetFolderPath('MyDocuments')) '408-preview'),
    [switch] $CheckOnly
)
$ErrorActionPreference = 'Stop'
$cli = Get-Command 'cli.bat' -ErrorAction SilentlyContinue
$tool = 'D:\WechatDevTools\cli.bat'
if (-not (Test-Path -LiteralPath $tool)) {
    if (!$cli -or !(Test-Path -LiteralPath (Join-Path (Split-Path $cli.Source) 'cli.js'))) {
        throw 'WeChat DevTools CLI not found.'
    }
    $tool = $cli.Source
}
$conf = Get-Content -Encoding UTF8 -Raw -LiteralPath (Join-Path $PSScriptRoot 'project.config.json') | ConvertFrom-Json
if ($conf.miniprogramRoot -ne 'miniprogram/' -or $conf.compileType -ne 'miniprogram') {
    throw 'Unexpected project root or type.'
}
& node (Join-Path $PSScriptRoot 'verify.cjs')
if ($LASTEXITCODE -ne 0) { throw 'Offline validation failed. Preview was not requested.' }
if ($CheckOnly) { return }
if ($conf.appid -notmatch '^wx[a-f0-9]{16}$') {
    throw 'In WeChat DevTools, import this folder using your own test AppID.'
}
if (-not (Test-Path -LiteralPath $OutDir)) { New-Item -ItemType Directory -Path $OutDir | Out-Null }
$folder = (Resolve-Path -LiteralPath $OutDir).ProviderPath
if ($folder.StartsWith($PSScriptRoot, [System.StringComparison]::OrdinalIgnoreCase)) {
    throw 'Choose an output directory outside the WeChat project.'
}
$stamp = Get-Date -Format 'yyyyMMdd-HHmmss-fff'
$qr = Join-Path $folder ("408-wechat-" + $stamp + '.png')
try {
    & $tool preview --lang zh --project $PSScriptRoot --qr-format image --qr-output $qr
    if ($LASTEXITCODE -ne 0 -or !(Test-Path -LiteralPath $qr -PathType Leaf)) {
        throw 'No new preview file. Check WeChat sign-in, test AppID and IDE service port.'
    }
    $bytes = [System.IO.File]::ReadAllBytes($qr)
    if ($bytes.Length -lt 200 -or ($bytes[0..3] -join ',') -notin @('137,80,78,71','255,216,255,224','255,216,255,225','255,216,255,219')) {
        throw 'The preview output is not a valid image.'
    }
    Write-Output $qr
} finally {
    Write-Output 'If temporarily enabled, switch the IDE service port back off in Security settings.'
}
