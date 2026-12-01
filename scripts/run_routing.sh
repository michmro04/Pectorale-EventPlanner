#!/usr/bin/env bash
# Startuje lokalny serwer MOTIS (domyślnie http://localhost:8080).
set -euo pipefail

DATA_DIR="$(cd "$(dirname "$0")/.." && pwd)/routing-data"
MOTIS_BIN="$(find "$DATA_DIR/motis" -type f -name motis 2>/dev/null | head -n1 || true)"
if [ -z "$MOTIS_BIN" ] || [ ! -d "$DATA_DIR/data" ]; then
  echo "Brak MOTIS albo danych. Uruchom najpierw ./scripts/setup_routing.sh" >&2
  exit 1
fi
cd "$DATA_DIR"
exec "$MOTIS_BIN" server
