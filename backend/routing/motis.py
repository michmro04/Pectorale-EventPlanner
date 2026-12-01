"""Klient API MOTIS (lokalna instancja albo publiczny Transitous - to samo API)."""
from datetime import datetime
from zoneinfo import ZoneInfo

import httpx

from models import Leg, Mode, Place, RouteOption
from routing.polyline import decode_polyline

DIRECT_MODES = {"walk": "WALK", "bike": "BIKE", "car": "CAR"}
STREET_LEG_MODES = {"WALK", "BIKE", "CAR", "RENTAL", "CAR_PARKING", "CAR_DROPOFF"}
LOCAL_TZ = ZoneInfo("Europe/Warsaw")
# Domyślnie MOTIS liczy trasy bezpośrednie tylko do 30 min - za mało na rower/spacer przez Trójmiasto.
MAX_DIRECT_SECONDS = 4 * 3600


class MotisUnavailable(Exception):
    """Serwer nie odpowiada / zwraca błąd 5xx - warto spróbować fallbacku."""


class NoRoute(Exception):
    """Serwer działa, ale dla tego zapytania nie ma trasy."""


class MotisClient:
    def __init__(self, http: httpx.AsyncClient, base_url: str, source: str,
                 user_agent: str, timeout: float = 15.0):
        self.http = http
        self.base_url = base_url.rstrip("/")
        self.source = source
        self.headers = {"User-Agent": user_agent}
        self.timeout = timeout

    async def _get(self, path: str, params: dict):
        try:
            response = await self.http.get(self.base_url + path, params=params,
                                           headers=self.headers, timeout=self.timeout)
        except httpx.HTTPError as error:
            raise MotisUnavailable(f"{self.source}: {type(error).__name__} {error}") from error

        if response.status_code >= 500 or response.status_code == 429:
            raise MotisUnavailable(f"{self.source}: HTTP {response.status_code}")
        if response.status_code != 200:
            raise NoRoute(f"{self.source}: HTTP {response.status_code} {response.text[:200]}")
        return response.json()

    # ---------- routing ----------

    async def route(self, mode: Mode, start: tuple[float, float], end: tuple[float, float],
                    time: datetime, arrive_by: bool) -> RouteOption:
        params = {
            "fromPlace": f"{start[0]},{start[1]}",
            "toPlace": f"{end[0]},{end[1]}",
            "time": time.isoformat(),
            "arriveBy": str(arrive_by).lower(),
        }
        if mode == "transit":
            # Bez trybów bezpośrednich - inaczej MOTIS ucina połączenia wolniejsze niż spacer.
            params.update({
                "directModes": "",
                "timetableView": "false",  # czekanie na pierwszy odjazd wliczamy w czas podróży
                "detailedTransfers": "true",
            })
            data = await self._get("/api/v6/plan", params)
            itineraries = [it for it in data.get("itineraries", []) if _has_transit(it)]
            if not itineraries:
                raise NoRoute("brak połączeń komunikacją w tym czasie")
            # Wybieramy połączenie, które najszybciej dowozi (lub najpóźniej wyrusza przy arrive_by).
            if arrive_by:
                best = max(itineraries, key=lambda it: (it["startTime"], -it["transfers"]))
            else:
                best = min(itineraries, key=lambda it: (it["endTime"], it["transfers"]))
            return self._to_route_option("transit", best)

        params.update({
            "directModes": DIRECT_MODES[mode],
            "transitModes": "",
            "maxDirectTime": MAX_DIRECT_SECONDS,
        })
        data = await self._get("/api/v6/plan", params)
        direct = data.get("direct", [])
        if not direct:
            raise NoRoute(f"brak trasy ({mode}) krótszej niż {MAX_DIRECT_SECONDS // 3600} h")
        best = min(direct, key=lambda it: it["duration"])
        return self._to_route_option(mode, best)

    def _to_route_option(self, mode: Mode, itinerary: dict) -> RouteOption:
        legs: list[Leg] = []
        geometry: list[list[float]] = []
        distance_m = 0.0
        walk_s = 0

        for raw in itinerary["legs"]:
            leg_geometry = _leg_geometry(raw)
            if geometry and leg_geometry and geometry[-1] == leg_geometry[0]:
                geometry.extend(leg_geometry[1:])
            else:
                geometry.extend(leg_geometry)
            if raw.get("distance") is not None:
                distance_m += raw["distance"]
            if raw["mode"] == "WALK":
                walk_s += raw["duration"]

            is_transit = raw["mode"] not in STREET_LEG_MODES
            legs.append(Leg(
                mode=raw["mode"],
                from_name=raw["from"]["name"],
                to_name=raw["to"]["name"],
                start_time=_local(raw["startTime"]),
                end_time=_local(raw["endTime"]),
                duration_min=round(raw["duration"] / 60),
                distance_m=raw.get("distance"),
                line=(raw.get("routeShortName") or raw.get("displayName")) if is_transit else None,
                headsign=raw.get("headsign") if is_transit else None,
                agency=raw.get("agencyName") if is_transit else None,
                route_color=raw.get("routeColor") if is_transit else None,
                geometry=leg_geometry,
            ))

        return RouteOption(
            mode=mode,
            source=self.source,
            duration_min=round(itinerary["duration"] / 60),
            start_time=_local(itinerary["startTime"]),
            end_time=_local(itinerary["endTime"]),
            # Dla komunikacji dystans nie jest podawany dla odcinków pojazdem - nie zgadujemy.
            distance_km=round(distance_m / 1000, 1) if mode != "transit" and distance_m else None,
            transfers=itinerary["transfers"] if mode == "transit" else None,
            walk_min=round(walk_s / 60) if mode == "transit" else None,
            geometry=geometry,
            legs=legs,
        )

    # ---------- geokodowanie ----------

    async def geocode(self, text: str, limit: int = 5,
                      near: tuple[float, float] | None = None) -> list[Place]:
        params: dict = {"text": text, "numResults": limit, "language": "pl"}
        if near:
            params["place"] = f"{near[0]},{near[1]}"
        data = await self._get("/api/v1/geocode", params)
        return [_to_place(m) for m in data]

    async def reverse_geocode(self, lat: float, lon: float, limit: int = 3) -> list[Place]:
        data = await self._get("/api/v1/reverse-geocode",
                               {"place": f"{lat},{lon}", "numResults": limit})
        return [_to_place(m) for m in data]

    async def health(self) -> bool:
        try:
            response = await self.http.get(self.base_url + "/api/v1/health",
                                           headers=self.headers, timeout=3)
            return response.status_code == 200
        except httpx.HTTPError:
            return False


def _local(timestamp: str) -> datetime:
    """MOTIS zwraca czasy w UTC ("...Z") - oddajemy je w czasie polskim."""
    return datetime.fromisoformat(timestamp.replace("Z", "+00:00")).astimezone(LOCAL_TZ)


def _has_transit(itinerary: dict) -> bool:
    return any(leg["mode"] not in STREET_LEG_MODES for leg in itinerary["legs"])


def _leg_geometry(leg: dict) -> list[list[float]]:
    encoded = leg.get("legGeometry")
    if not encoded or not encoded.get("points"):
        return []
    return decode_polyline(encoded["points"], encoded.get("precision", 7))


def _to_place(match: dict) -> Place:
    areas = match.get("areas") or []
    # Miasto: obszar oznaczony jako domyślny do wyświetlania, inaczej gmina/miasto (admin level 7-8).
    city = next((a["name"] for a in areas if a.get("default")), None)
    if city is None:
        city = next((a["name"] for a in areas if a.get("adminLevel") in (8, 7)), None)

    street = match.get("street")
    house_number = match.get("houseNumber")
    name = match["name"]
    if match["type"] == "ADDRESS" and street and house_number:
        main = f"{street} {house_number}"
    else:
        main = name
    label = f"{main}, {city}" if city and city not in main else main

    return Place(
        name=name,
        type=match["type"],
        lat=match["lat"],
        lon=match["lon"],
        street=street,
        house_number=house_number,
        city=city,
        zip=match.get("zip"),
        label=label,
        score=match.get("score"),
    )
