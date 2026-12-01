# Startuje lokalny serwer MOTIS (domyślnie http://localhost:8080).
# Wymaga wcześniejszego .\scripts\setup_routing.ps1

$ErrorActionPreference = 'Stop'

$dataDir = Join-Path (Split-Path -Parent $PSScriptRoot) 'routing-data'
$motisExe = Get-ChildItem -Path (Join-Path $dataDir 'motis') -Filter 'motis.exe' -Recurse -ErrorAction SilentlyContinue | Select-Object -First 1
if (-not $motisExe -or -not (Test-Path (Join-Path $dataDir 'data'))) {
    throw 'Brak MOTIS albo zaimportowanych danych. Uruchom najpierw .\scripts\setup_routing.ps1'
}

Push-Location $dataDir
try {
    & $motisExe.FullName server
}
finally {
    Pop-Location
}
