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
from pathlib import Path

events_path = Path(__file__).with_name("events.json")
with events_path.open(encoding="utf-8") as file:
    events = json.load(file)

user_tags_path = Path(__file__).with_name("user_tags.json")
with user_tags_path.open(encoding="utf-8") as file:
    user_data = json.load(file)

if not isinstance(user_data, dict) or not isinstance(user_data.get("Tags"), list):
    raise ValueError("user_tags.json must contain a 'Tags' list")
if not all(isinstance(tag, str) for tag in user_data["Tags"]):
    raise ValueError("'Tags' in user_tags.json must contain only strings")

EXCLUSIVE_PAIRS = {
    frozenset({"wiek_ponizej_60", "wiek_60_plus"}),
    frozenset({"czas_krotki", "czas_dlugi"}),
    frozenset({"rano", "popoludnie"}),
    frozenset({"rano", "wieczor"}),
    frozenset({"popoludnie", "wieczor"}),
    frozenset({"dzis", "jutro"}),
    frozenset({"indoor", "outdoor"}),
    frozenset({"z_dziecmi", "bez_dzieci"}),
    frozenset({"darmowe", "platne"}),
}


def recommend(user_tags, limit=5):
    wanted = {tag.strip().casefold() for tag in user_tags if tag.strip()}
    if not wanted:
        return []

    ranked = []
    for event in events:
        event_tags = {tag.casefold() for tag in event.get("Tags", [])}
        matched = wanted & event_tags
        conflicts = {
            (preferred, actual)
            for preferred in wanted
            for actual in event_tags
            if frozenset({preferred, actual}) in EXCLUSIVE_PAIRS
        }
        score = len(matched) - len(conflicts)
        ranked.append((score, event, sorted(matched), sorted(conflicts)))

    ranked.sort(key=lambda result: result[0], reverse=True)
    return ranked[:limit]


for score, event, _, _ in recommend(user_data["Tags"]):
    print(f"{event['Title']} - score: {score}")