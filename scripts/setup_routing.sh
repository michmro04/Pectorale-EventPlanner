#!/usr/bin/env bash
# Instaluje i przygotowuje lokalny silnik routingu MOTIS (Linux / macOS, bez Dockera).
#
#   ./scripts/setup_routing.sh               # pierwsza instalacja: binarka + dane + import
#   ./scripts/setup_routing.sh --update-data # odświeża OSM/GTFS i robi ponowny import
#   ./scripts/setup_routing.sh --serve       # po przygotowaniu od razu startuje serwer
#
# Serwer później: ./scripts/run_routing.sh  (http://localhost:8080)
set -euo pipefail

UPDATE=0
SERVE=0
for arg in "$@"; do
  case "$arg" in
    --update-data) UPDATE=1 ;;
    --serve) SERVE=1 ;;
    *) echo "Nieznany argument: $arg" >&2; exit 1 ;;
  esac
done

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
DATA_DIR="$(dirname "$SCRIPT_DIR")/routing-data"
MOTIS_DIR="$DATA_DIR/motis"
mkdir -p "$DATA_DIR"

# 1. Binarka MOTIS
MOTIS_BIN="$(find "$MOTIS_DIR" -type f -name motis 2>/dev/null | head -n1 || true)"
if [ -z "$MOTIS_BIN" ]; then
  case "$(uname -s)-$(uname -m)" in
    Linux-x86_64) TARGET=linux-amd64 ;;
    Linux-aarch64|Linux-arm64) TARGET=linux-arm64 ;;
    Darwin-arm64) TARGET=macos-arm64 ;;
    *) echo "Brak gotowej binarki MOTIS dla $(uname -s)-$(uname -m)" >&2; exit 1 ;;
  esac
  echo "Pobieram MOTIS ($TARGET)..."
  mkdir -p "$MOTIS_DIR"
  curl -fL "https://github.com/motis-project/motis/releases/latest/download/motis-${TARGET}.tar.bz2" \
    | tar xj -C "$MOTIS_DIR"
  MOTIS_BIN="$(find "$MOTIS_DIR" -type f -name motis | head -n1)"
  chmod +x "$MOTIS_BIN"
fi
echo "MOTIS: $MOTIS_BIN"

# 2. Dane: OSM + GTFS
FILES=()
while IFS='|' read -r name url; do
  name="$(echo "$name" | tr -d '\r' | xargs)"
  url="$(echo "${url:-}" | tr -d '\r' | xargs)"
  [ -z "$name" ] && continue
  case "$name" in \#*) continue ;; esac
  FILES+=("$name")
  if [ -f "$DATA_DIR/$name" ] && [ "$UPDATE" -eq 0 ]; then
    echo "Jest już: $name"
    continue
  fi
  echo "Pobieram $name ..."
  curl -fL -A "EventPlanner-routing-setup" -o "$DATA_DIR/$name.part" "$url"
  mv "$DATA_DIR/$name.part" "$DATA_DIR/$name"
done < "$SCRIPT_DIR/routing_feeds.txt"

# 3. Konfiguracja + import
cd "$DATA_DIR"
if [ ! -f config.yml ]; then
  echo "Generuję config.yml..."
  "$MOTIS_BIN" config "${FILES[@]}"
fi
echo "Import danych (pierwszy raz kilka minut)..."
"$MOTIS_BIN" import

echo "Gotowe. Start serwera: ./scripts/run_routing.sh"
if [ "$SERVE" -eq 1 ]; then
  exec "$SCRIPT_DIR/run_routing.sh"
fi
