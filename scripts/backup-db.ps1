param(
    [string]$OutputDirectory = "",
    [int]$RetentionDays = 14
)

$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
if ([string]::IsNullOrWhiteSpace($OutputDirectory)) {
    $OutputDirectory = Join-Path $projectRoot 'backups'
}

$resolvedProject = [System.IO.Path]::GetFullPath($projectRoot)
$resolvedOutput = [System.IO.Path]::GetFullPath($OutputDirectory)
if (-not $resolvedOutput.StartsWith($resolvedProject, [System.StringComparison]::OrdinalIgnoreCase)) {
    throw "Backup directory must stay inside project root: $resolvedProject"
}

$envFile = Join-Path $projectRoot '.env'
if (Test-Path -LiteralPath $envFile) {
    foreach ($line in Get-Content -LiteralPath $envFile) {
        if ($line -match '^\s*#' -or $line -notmatch '=') { continue }
        $name, $value = $line -split '=', 2
        if (-not [string]::IsNullOrWhiteSpace($name) -and -not (Test-Path "Env:$name")) {
            Set-Item -Path "Env:$name" -Value $value.Trim()
        }
    }
}

$database = if ($env:DB_NAME) { $env:DB_NAME } else { 'vintravel' }
$username = if ($env:DB_USERNAME) { $env:DB_USERNAME } else { 'root' }
$password = if ($env:DB_PASSWORD) { $env:DB_PASSWORD } else { 'root' }
$hostName = if ($env:DB_HOST) { $env:DB_HOST } else { '127.0.0.1' }
$port = if ($env:DB_PORT) { $env:DB_PORT } else { '3306' }

$dump = Get-Command mysqldump -ErrorAction SilentlyContinue
if (-not $dump) {
    throw 'mysqldump was not found. Install MySQL client tools or add them to PATH.'
}

New-Item -ItemType Directory -Path $resolvedOutput -Force | Out-Null
$stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$target = Join-Path $resolvedOutput "vintravel-$stamp.sql"

$previousPassword = $env:MYSQL_PWD
try {
    $env:MYSQL_PWD = $password
    & $dump.Source --host=$hostName --port=$port --user=$username --single-transaction --routines --triggers --events --default-character-set=utf8mb4 $database | Set-Content -LiteralPath $target -Encoding utf8
    if ($LASTEXITCODE -ne 0) { throw "mysqldump failed with exit code $LASTEXITCODE" }
} finally {
    $env:MYSQL_PWD = $previousPassword
}

if ((Get-Item -LiteralPath $target).Length -lt 1024) {
    throw "Backup file is unexpectedly small: $target"
}

$cutoff = (Get-Date).AddDays(-1 * [Math]::Abs($RetentionDays))
Get-ChildItem -LiteralPath $resolvedOutput -Filter 'vintravel-*.sql' -File |
    Where-Object LastWriteTime -lt $cutoff |
    Remove-Item -Force

Write-Output "Database backup created: $target"
