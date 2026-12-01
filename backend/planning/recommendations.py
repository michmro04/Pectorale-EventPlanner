import json
from pathlib import Path
from typing import Any

from planning.distance import distance_km

TAGGED_EVENTS_FILE = (
    Path(__file__).resolve().parents[2] / "trojmiasto-scraper" / "events.json"
)

EXCLUSIVE_PAIRS = {
    frozenset({"wiek_ponizej_26", "wiek_26_60"}),
    frozenset({"wiek_ponizej_26", "wiek_60_plus"}),
    frozenset({"wiek_26_60", "wiek_60_plus"}),
    frozenset({"tanie", "drogie"}),
    frozenset({"czas_krotki", "czas_dlugi"}),
    frozenset({"rano", "popoludnie"}),
    frozenset({"rano", "wieczor"}),
    frozenset({"popoludnie", "wieczor"}),
    frozenset({"dzis", "jutro"}),
    frozenset({"indoor", "outdoor"}),
    frozenset({"z_dziecmi", "bez_dzieci"}),
    frozenset({"darmowe", "platne"}),
}


def load_tagged_events() -> list[dict[str, Any]]:
    with TAGGED_EVENTS_FILE.open(encoding="utf-8") as file:
        events = json.load(file)

    if not isinstance(events, list) or not all(
        isinstance(event, dict) for event in events
    ):
        raise ValueError("trojmiasto-scraper/events.json must contain a list of events")
    return events


def recommend_events(
    events: list[dict[str, Any]],
    user_tags: list[str],
    user_lat: float,
    user_lng: float,
    limit: int = 5,
) -> list[dict[str, Any]]:
    wanted = {tag.strip().casefold() for tag in user_tags if tag.strip()}
    if not wanted:
        return []

    ranked: list[tuple[int, float | None, dict[str, Any]]] = []
    for event in events:
        event_tags = event.get("Tags", [])
        if not isinstance(event_tags, list) or not all(
            isinstance(tag, str) for tag in event_tags
        ):
            raise ValueError(
                f"Event '{event.get('Title', '<unknown>')}' must have "
                "a list of string tags"
            )

        coordinates = event.get("Coordinates")
        if coordinates is not None and (
            not isinstance(coordinates, list)
            or len(coordinates) != 2
            or not all(isinstance(value, (int, float)) for value in coordinates)
        ):
            raise ValueError(
                f"Event '{event.get('Title', '<unknown>')}' must have "
                "[latitude, longitude] in 'Coordinates', or null"
            )

        normalized_event_tags = {tag.casefold() for tag in event_tags}
        matched = wanted & normalized_event_tags
        conflicts = {
            (preferred, actual)
            for preferred in wanted
            for actual in normalized_event_tags
            if frozenset({preferred, actual}) in EXCLUSIVE_PAIRS
        }
        score = len(matched) - len(conflicts)

        distance = distance_km(
            user_lat,
            user_lng,
            coordinates[0] if coordinates is not None else None,
            coordinates[1] if coordinates is not None else None,
        )
        ranked.append((score, distance, event))

    ranked.sort(
        key=lambda result: (
            -result[0],
            result[1] is None,
            result[1] if result[1] is not None else 0,
        )
    )
    return [
        {**event, "score": score}
        for score, _, event in ranked[:limit]
    ]
