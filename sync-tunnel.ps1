# Sinkronisasi otomatis URL Cloudflare Quick Tunnel ke web/vercel.json & push ke GitHub (Vercel)
$ErrorActionPreference = 'Stop'

$match = docker logs anatomica_tunnel 2>&1 |
  Select-String -Pattern 'https://[a-z0-9-]+\.trycloudflare\.com' |
  Select-Object -Last 1

if (-not $match) {
  Write-Host 'URL tunnel tidak ditemukan di log anatomica_tunnel. Pastikan Docker sedang berjalan.' -ForegroundColor Red
  exit 1
}

$url = $match.Matches[0].Value
Write-Host "Tunnel aktif ditemukan: $url" -ForegroundColor Cyan

# Cek health endpoint tunnel
$health = (Invoke-WebRequest -Uri "$url/api/health" -UseBasicParsing).Content
Write-Host "API Health: $health" -ForegroundColor Green

$vercelPath = Join-Path $PSScriptRoot 'web\vercel.json'
$json = Get-Content $vercelPath -Raw
$updated = [regex]::Replace($json, 'https://[a-z0-9-]+\.trycloudflare\.com', $url)

if ($updated -eq $json) {
  Write-Host 'web/vercel.json sudah memakai URL tunnel terbaru.' -ForegroundColor Yellow
  exit 0
}

Set-Content -Path $vercelPath -Value $updated -NoNewline
git -C $PSScriptRoot add web/vercel.json
git -C $PSScriptRoot commit -m "chore: sync cloudflare tunnel url to vercel"
git -C $PSScriptRoot push origin main

Write-Host 'Selesai! Vercel akan auto-deploy dalam ~25 detik.' -ForegroundColor Green
