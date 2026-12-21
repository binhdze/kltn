param(
    [string]$Container = "vintravel-mysql",
    [string]$Database = "vintravel",
    [string]$User = "root",
    [string]$Password = "root",
    [string]$OutputDirectory = "./backups"
)

$ErrorActionPreference = "Stop"
$resolvedOutput = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot "..\$OutputDirectory"))
New-Item -ItemType Directory -Path $resolvedOutput -Force | Out-Null
$timestamp = Get-Date -Format "yyyyMMdd-HHmmss"
$target = Join-Path $resolvedOutput "$Database-$timestamp.sql"

docker exec $Container mysqldump --single-transaction --routines --triggers `
    "-u$User" "-p$Password" $Database | Set-Content -Path $target -Encoding utf8

if (-not (Test-Path $target) -or (Get-Item $target).Length -lt 100) {
    throw "Database backup is empty or incomplete: $target"
}

Write-Output "Backup created: $target"
