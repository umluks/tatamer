<#
.SYNOPSIS
    Gera chave SSH dedicada para o deploy do GitHub Actions na HostGator
    e um JWT_SECRET forte para produção.
.DESCRIPTION
    Não envia nem grava segredos no repositório. Salva a chave SSH em $HOME\.ssh\tatamer_hostgator_deploy.
#>

$ErrorActionPreference = "Stop"

$sshDir = Join-Path $HOME ".ssh"
if (-not (Test-Path $sshDir)) {
    New-Item -ItemType Directory -Path $sshDir | Out-Null
}

$keyPath = Join-Path $sshDir "tatamer_hostgator_deploy"
if (Test-Path $keyPath) {
    Write-Host "[TATAMER] Chave SSH ja existe em: $keyPath" -ForegroundColor Yellow
} else {
    Write-Host "[TATAMER] Gerando par de chaves SSH ed25519 para deploy..." -ForegroundColor Cyan
    ssh-keygen -t ed25519 -C "github-actions-tatamer-hostgator" -f $keyPath -N '""'
}

$bytes = New-Object byte[] 32
[System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
$jwtSecret = ($bytes | ForEach-Object { $_.ToString("x2") }) -join ""

Write-Host ""
Write-Host "=== 1. CHAVE PUBLICA (cole em ~/.ssh/authorized_keys na HostGator) ===" -ForegroundColor Green
Get-Content "$keyPath.pub"

Write-Host ""
Write-Host "=== 2. CHAVE PRIVADA (cole no GitHub Secret HOSTGATOR_SSH_KEY) ===" -ForegroundColor Green
Get-Content $keyPath

Write-Host ""
Write-Host "=== 3. JWT_SECRET SUGERIDO (use no .env da HostGator e no GitHub Secret JWT_SECRET) ===" -ForegroundColor Green
Write-Host $jwtSecret
