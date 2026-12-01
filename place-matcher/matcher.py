"""
    # Wiek
    "wiek_ponizej_60",
    "wiek_40_plus",
    "wiek_60_plus",
    # Płeć
    "kobieta",
    "mezczyzna",
    # Czas
    "czas_krotki",
    "czas_dlugi",
    "rano",
    "popoludnie",
    "wieczor",
    "dzis",
    "jutro",
    # Miejsce i dostępność
    "outdoor",
    "indoor",
    "blisko",
    "cale_miasto",
    "dostepnosc",
    "pelna_mobilnosc",
    # Charakter wydarzenia
    "spokojnie",
    "aktywnie",
    "widz",
    "uczestnik",
    # Budżet
    "darmowe",
    "platne",
    "tanie",
    "drogie",
    # Towarzystwo
    "solo",
    "grupa",
    "z_dziecmi",
    "bez_dzieci",
    "dzieci_male",
    "dzieci_starsze",
    "wozek",
    # Język
    "jezyk_pl",
    "jezyk_obcy",
    # Transport
    "transport_auto",
    "transport_komunikacja",
    "transport_rower",
    "transport_pieszo",
"""

import json
import sys
from pathlib import Path

backend_path = Path(__file__).resolve().parents[1] / "backend"
sys.path.insert(0, str(backend_path))

from planning.recommendations import load_tagged_events, recommend_events

user_tags_path = Path(__file__).with_name("user_tags.json")
with user_tags_path.open(encoding="utf-8") as file:
    user_data = json.load(file)

if not isinstance(user_data, dict) or not isinstance(user_data.get("tags"), list):
    raise ValueError("user_tags.json must contain a 'tags' list")
if not all(isinstance(tag, str) for tag in user_data["tags"]):
    raise ValueError("'tags' in user_tags.json must contain only strings")

location = user_data.get("location")
if not isinstance(location, dict) or not all(
    isinstance(location.get(key), (int, float)) for key in ("lat", "lng")
):
    raise ValueError("user_tags.json must contain numeric location 'lat' and 'lng'")

top_events = recommend_events(
    load_tagged_events(),
    user_data["tags"],
    location["lat"],
    location["lng"],
)
print(json.dumps(top_events, ensure_ascii=False, indent=2))