import asyncio
import math
import os
from datetime import datetime
from zoneinfo import ZoneInfo

import httpx

from cache import SimpleCache
from models import (BatchGeocodeItem, CompareRequest, CompareRow, Mode, ModeSummary,
                    Place, RouteOption, RoutesResponse)
from routing.motis import MotisClient, MotisUnavailable, NoRoute

LOCAL_TZ = ZoneInfo("Europe/Warsaw")
USER_AGENT = "Pectorale-EventPlanner/0.1 (https://github.com/michmro04/Pectorale-EventPlanner)"

# Trasy uliczne nie zależą od godziny - trzymamy długo. Komunikacja zależy od rozkładu.
CACHE_TTL = {"walk": 86400, "bike": 86400, "car": 86400, "transit": 600}
GEOCODE_TTL = 86400
TRANSIT_TIME_BUCKET_MIN = 15
# Domyślny punkt, wokół którego geokoder preferuje wyniki ("Grunwaldzka 5" = ta w Trójmieście).
TRICITY_CENTER = (54.43, 18.58)


class RoutingService:
    def __init__(self, http: httpx.AsyncClient):
        # Domyślnie publiczny Transitous (MOTIS) - nic nie trzeba instalować.
        # Opcjonalnie: lokalny MOTIS ze scripts/setup_routing.ps1 -> ROUTING_URL=http://localhost:8080
        primary_url = os.getenv("ROUTING_URL") or "https://api.transitous.org"
        self.primary = MotisClient(http, primary_url, source=_source_name(primary_url),
                                   user_agent=USER_AGENT, timeout=20)
        fallback_url = os.getenv("ROUTING_FALLBACK_URL", "")
        self.fallback = (MotisClient(http, fallback_url, source="transitous",
                                     user_agent=USER_AGENT, timeout=20)
                         if fallback_url else None)
        # Ogranicza liczbę równoległych zapytań, żeby /compare z 50 miejscami nie zalał silnika.
        self.semaphore = asyncio.Semaphore(int(os.getenv("ROUTING_MAX_CONCURRENCY", "4")))
        # Publiczny serwer ma zasadę fair use - pytamy go oszczędnie.
        self.fallback_semaphore = asyncio.Semaphore(2)
        self.cache = SimpleCache()

    # ---------- wspólne ----------

    async def _call(self, method: str, *args, **kwargs):
        """Woła lokalny MOTIS, a gdy nie odpowiada - publiczny Transitous."""
        async with self.semaphore:
            try:
                return await getattr(self.primary, method)(*args, **kwargs)
            except MotisUnavailable as error:
                if self.fallback is None:
                    raise
                print(f"Lokalny MOTIS niedostępny ({error}), używam fallbacku")
        async with self.fallback_semaphore:
            try:
                return await getattr(self.fallback, method)(*args, **kwargs)
            except MotisUnavailable as error:
                print(f"Fallback też niedostępny: {error}")
                raise

    async def status(self) -> dict:
        return {
            "server": self.primary.base_url,
            "online": await self.primary.health(),
            "fallback": self.fallback.base_url if self.fallback else None,
        }

    # ---------- trasy ----------

    async def route(self, mode: Mode, start: tuple[float, float], end: tuple[float, float],
                    time: datetime | None = None, arrive_by: bool = False) -> RouteOption:
        time = normalize_time(time)
        key = f"{mode}:{start[0]:.5f},{start[1]:.5f}->{end[0]:.5f},{end[1]:.5f}"
        if mode == "transit":
            key += f"@{'arr' if arrive_by else 'dep'}:{time_bucket(time).isoformat()}"

        cached = self.cache.get(key)
        if cached is not None:
            return cached

        route = await self._call("route", mode, start, end, time, arrive_by)
        self.cache.set(key, route, CACHE_TTL[mode])
        return route

    async def routes(self, start: tuple[float, float], end: tuple[float, float],
                     modes: list[Mode], time: datetime | None = None,
                     arrive_by: bool = False) -> RoutesResponse:
        results = await asyncio.gather(
            *(self.route(mode, start, end, time, arrive_by) for mode in modes),
            return_exceptions=True,
        )
        response = RoutesResponse(routes=[])
        for mode, result in zip(modes, results):
            if isinstance(result, RouteOption):
                response.routes.append(result)
            else:
                response.unavailable[mode] = _describe_error(result)
        return response

    async def compare(self, request: CompareRequest) -> list[CompareRow]:
        start = (request.origin.lat, request.origin.lon)

        async def one(dest) -> CompareRow:
            result = await self.routes(start, (dest.lat, dest.lon), request.modes,
                                       request.time, request.arrive_by)
            summaries: dict[str, ModeSummary | None] = {mode: None for mode in request.modes}
            for route in result.routes:
                summaries[route.mode] = ModeSummary(
                    duration_min=route.duration_min,
                    distance_km=route.distance_km,
                    transfers=route.transfers,
                    start_time=route.start_time,
                    end_time=route.end_time,
                )
            return CompareRow(destination_id=dest.id, name=dest.name,
                              results=summaries, unavailable=result.unavailable)

        return list(await asyncio.gather(*(one(d) for d in request.destinations)))

    # ---------- geokodowanie ----------

    async def geocode(self, text: str, limit: int = 5,
                      near: tuple[float, float] | None = None) -> list[Place]:
        text = text.strip()
        near = near or TRICITY_CENTER
        key = f"geo:{text.lower()}:{limit}:{near}"
        cached = self.cache.get(key)
        if cached is not None:
            return cached
        places = await self._call("geocode", text, limit, near)
        self.cache.set(key, places, GEOCODE_TTL)
        return places

    async def reverse_geocode(self, lat: float, lon: float, limit: int = 3) -> list[Place]:
        key = f"rev:{lat:.5f},{lon:.5f}:{limit}"
        cached = self.cache.get(key)
        if cached is not None:
            return cached
        places = await self._call("reverse_geocode", lat, lon, limit)
        self.cache.set(key, places, GEOCODE_TTL)
        return places

    async def geocode_batch(self, queries: list[str],
                            near: tuple[float, float] | None = None) -> list[BatchGeocodeItem]:
        async def one(query: str) -> BatchGeocodeItem:
            try:
                candidates = await self.geocode(query, 5, near)
            except (MotisUnavailable, NoRoute) as error:
                print(f"Geokodowanie '{query}' nie powiodło się: {error}")
                candidates = []
            return BatchGeocodeItem(
                query=query,
                best=candidates[0] if candidates else None,
                candidates=candidates,
                needs_review=is_ambiguous(candidates),
            )

        return list(await asyncio.gather(*(one(q) for q in queries)))


# ---------- pomocnicze ----------

def normalize_time(time: datetime | None) -> datetime:
    """Brak czasu = teraz. Czas bez strefy traktujemy jako czas polski."""
    if time is None:
        return datetime.now(LOCAL_TZ).replace(microsecond=0)
    if time.tzinfo is None:
        return time.replace(tzinfo=LOCAL_TZ)
    return time


def time_bucket(time: datetime) -> datetime:
    minutes = time.minute - time.minute % TRANSIT_TIME_BUCKET_MIN
    return time.replace(minute=minutes, second=0, microsecond=0)


def is_ambiguous(candidates: list[Place]) -> bool:
    """Do sprawdzenia przez człowieka: brak wyników albo dwa najlepsze wyniki
    z podobnym dopasowaniem, ale w różnych miejscach (np. ta sama ulica w Gdańsku i Gdyni)."""
    if not candidates:
        return True
    if len(candidates) == 1:
        return False
    first, second = candidates[0], candidates[1]
    if first.score is None or second.score is None:
        return False
    similar_score = abs(first.score - second.score) <= 0.1 * max(abs(first.score), 1e-9)
    return similar_score and distance_m(first, second) > 300


def distance_m(a: Place, b: Place) -> float:
    lat1, lat2 = math.radians(a.lat), math.radians(b.lat)
    dlat = lat2 - lat1
    dlon = math.radians(b.lon - a.lon)
    h = math.sin(dlat / 2) ** 2 + math.cos(lat1) * math.cos(lat2) * math.sin(dlon / 2) ** 2
    return 2 * 6371000 * math.asin(math.sqrt(h))


def _source_name(url: str) -> str:
    return "transitous" if "transitous.org" in url else "motis"


def _describe_error(error: BaseException) -> str:
    if isinstance(error, NoRoute):
        return str(error)
    if isinstance(error, MotisUnavailable):
        return "serwer routingu niedostępny"
    print(f"Nieoczekiwany błąd routingu: {error!r}")
    return "błąd wewnętrzny"
