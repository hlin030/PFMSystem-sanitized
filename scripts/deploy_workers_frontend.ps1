$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $PSScriptRoot
$web = Join-Path $root "web"

Set-Location $web

npm run cf:build
if ($LASTEXITCODE -ne 0) {
  throw "Cloudflare build failed."
}

npm run cf:deploy
if ($LASTEXITCODE -ne 0) {
  throw "Cloudflare deploy failed."
}

Write-Host "Cloudflare Workers frontend deployed."
