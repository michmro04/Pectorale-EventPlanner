import hashlib
import json
import re
from pathlib import Path

from models import Event

EVENTS_FILE = Path(__file__).resolve().parent.parent.parent / "trojmiasto-scraper" / "events.json"

TIME_PATTERN = re.compile(r"(\d{1,2})[:.](\d{2})")
PRICE_PATTERN = re.compile(r"(\d+(?:[.,]\d+)?)(?:\s*-\s*\d+(?:[.,]\d+)?)?\s*zł")


def parse_hours(raw: str) -> tuple[str | None, str | None]:
    times = []
    for match in TIME_PATTERN.finditer(raw):
        hour = int(match.group(1))
        minute = int(match.group(2))
        if hour <= 23 and minute <= 59:
            times.append(f"{hour:02d}:{minute:02d}")

    if len(times) == 0:
        return None, None

    start = times[0]
    end = None
    if len(times) >= 2 and "-" in raw:
        end = times[1]
    return start, end


def parse_price(raw: str) -> float | None:
    text = raw.lower()
    if "wstęp wolny" in text or "bezpłatn" in text or "za darmo" in text:
        return 0.0

    cheapest = None
    for value in PRICE_PATTERN.findall(text):
        price = float(value.replace(",", "."))
        if cheapest is None or price < cheapest:
            cheapest = price
    return cheapest


def make_price_label(price_min: float | None) -> str:
    if price_min is None:
        return "brak danych"
    if price_min == 0:
        return "0 zł"
    return f"od {price_min:g} zł"


def clean_address(raw: str) -> str | None:
    address = " ".join(raw.split()).replace(" ,", ",")
    if address == "":
        return None
    return address


def make_id(title: str, hour: str, address: str) -> str:
    text = f"{title}|{hour}|{address}"
    return "ev-" + hashlib.md5(text.encode("utf-8")).hexdigest()[:10]


def load_events() -> list[Event]:
    with EVENTS_FILE.open(encoding="utf-8") as file:
        raw_events = json.load(file)

    events = []
    seen_ids = set()

    for raw in raw_events:
        title = (raw.get("Title") or "").strip()
        if title == "":
            continue

        hour_text = raw.get("Hour") or ""
        address = clean_address(raw.get("Address") or "")
        event_id = make_id(title, hour_text, address or "")
        if event_id in seen_ids:
            continue
        seen_ids.add(event_id)

        lat = None
        lng = None
        coordinates = raw.get("Coordinates")
        if coordinates is not None and len(coordinates) == 2:
            lat = coordinates[0]
            lng = coordinates[1]

        start_time, end_time = parse_hours(hour_text)
        price_min = parse_price(raw.get("Offers") or "")

        events.append(Event(
            id=event_id,
            title=title,
            category=raw.get("Category") or "inne",
            address=address,
            lat=lat,
            lng=lng,
            start_time=start_time,
            end_time=end_time,
            price_min=price_min,
            price_label=make_price_label(price_min),
        ))

    return events
