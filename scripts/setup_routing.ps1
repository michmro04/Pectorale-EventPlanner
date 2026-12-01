# Instaluje i przygotowuje lokalny silnik routingu MOTIS (bez Dockera).
#
#   .\scripts\setup_routing.ps1              # pierwsza instalacja: binarka + dane + import
#   .\scripts\setup_routing.ps1 -UpdateData  # odświeża OSM/GTFS i robi ponowny import
#   .\scripts\setup_routing.ps1 -Serve       # po przygotowaniu od razu startuje serwer
#
# Serwer później uruchamiasz: .\scripts\run_routing.ps1  (http://localhost:8080)

param(
    [switch]$UpdateData,
    [switch]$Serve
)

$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'  # bez paska postępu Invoke-WebRequest jest wielokrotnie szybszy

$repoRoot = Split-Path -Parent $PSScriptRoot
$dataDir = Join-Path $repoRoot 'routing-data'
$motisDir = Join-Path $dataDir 'motis'
$feedsFile = Join-Path $PSScriptRoot 'routing_feeds.txt'

New-Item -ItemType Directory -Force $dataDir | Out-Null

# 1. Binarka MOTIS
$motisExe = Get-ChildItem -Path $motisDir -Filter 'motis.exe' -Recurse -ErrorAction SilentlyContinue | Select-Object -First 1
if (-not $motisExe) {
    Write-Host 'Pobieram MOTIS (najnowszy release)...'
    $zip = Join-Path $dataDir 'motis-windows.zip'
    Invoke-WebRequest 'https://github.com/motis-project/motis/releases/latest/download/motis-windows.zip' -OutFile $zip
    Expand-Archive $zip -DestinationPath $motisDir -Force
    Remove-Item $zip
    $motisExe = Get-ChildItem -Path $motisDir -Filter 'motis.exe' -Recurse | Select-Object -First 1
}
Write-Host "MOTIS: $($motisExe.FullName)"

# 2. Dane: OSM + GTFS
$files = @()
foreach ($line in Get-Content $feedsFile -Encoding UTF8) {
    $line = $line.Trim()
    if ($line -eq '' -or $line.StartsWith('#')) { continue }
    $name, $url = $line.Split('|', 2)
    $target = Join-Path $dataDir $name
    $files += $name
    if ((Test-Path $target) -and -not $UpdateData) {
        Write-Host "Jest już: $name"
        continue
    }
    Write-Host "Pobieram $name ..."
    $tmp = "$target.part"
    Invoke-WebRequest $url -OutFile $tmp -UserAgent 'EventPlanner-routing-setup'
    Move-Item $tmp $target -Force
}

# 3. Konfiguracja + import
Push-Location $dataDir
try {
    if (-not (Test-Path 'config.yml')) {
        Write-Host 'Generuję config.yml...'
        & $motisExe.FullName config @files
        if ($LASTEXITCODE -ne 0) { throw "motis config zakończył się kodem $LASTEXITCODE" }
    }
    Write-Host 'Import danych (pierwszy raz kilka minut)...'
    & $motisExe.FullName import
    if ($LASTEXITCODE -ne 0) { throw "motis import zakończył się kodem $LASTEXITCODE" }
}
finally {
    Pop-Location
}

Write-Host 'Gotowe. Start serwera: .\scripts\run_routing.ps1'
if ($Serve) {
    & (Join-Path $PSScriptRoot 'run_routing.ps1')
}
