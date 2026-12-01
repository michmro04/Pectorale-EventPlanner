import math

from models import Event, EventWithDistance

EARTH_RADIUS_KM = 6371.0


def distance_km(lat1: float | None, lng1: float | None,
                lat2: float | None, lng2: float | None) -> float | None:
    """Odległość w linii prostej (wzór haversine). None, gdy brakuje któregoś punktu."""
    if lat1 is None or lng1 is None or lat2 is None or lng2 is None:
        return None

    lat1_rad = math.radians(lat1)
    lat2_rad = math.radians(lat2)
    delta_lat = math.radians(lat2 - lat1)
    delta_lng = math.radians(lng2 - lng1)

    a = (math.sin(delta_lat / 2) ** 2
         + math.cos(lat1_rad) * math.cos(lat2_rad) * math.sin(delta_lng / 2) ** 2)
    return 2 * EARTH_RADIUS_KM * math.asin(math.sqrt(a))


def events_by_distance(events: list[Event], lat: float, lng: float,
                       radius_km: float | None = None, limit: int = 20,
                       include_unknown: bool = False) -> list[EventWithDistance]:
    """Wydarzenia posortowane od najbliższego punktu (lat, lng)."""
    known = []    # pary (odległość, numer wydarzenia na liście)
    unknown = []  # wydarzenia bez współrzędnych

    for index in range(len(events)):
        event = events[index]
        distance = distance_km(lat, lng, event.lat, event.lng)
        if distance is None:
            unknown.append(event)
        elif radius_km is None or distance <= radius_km:
            known.append((distance, index))

    known.sort()

    result = []
    for distance, index in known:
        result.append(EventWithDistance(**events[index].model_dump(),
                                        distance_km=round(distance, 2)))

    if include_unknown:
        for event in unknown:
            result.append(EventWithDistance(**event.model_dump(), distance_km=None))

    return result[:limit]
