from contextlib import asynccontextmanager
from datetime import datetime
from typing import Any

import httpx
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware

load_dotenv()  # przed importem serwisu - czyta ROUTING_URL itp.

from models import (ALL_MODES, BatchGeocodeItem, BatchGeocodeRequest, CompareRequest,
                    CompareRow, Mode, Place, RecommendationRequest, RoutesResponse)
from routing.motis import MotisUnavailable, NoRoute
from routing.service import RoutingService
from events.loader import load_events
from models import Event, EventWithDistance
from planning.distance import events_by_distance
from planning.recommendations import load_tagged_events, recommend_events

import os

routing: RoutingService

events: list[Event] = load_events()
tagged_events = load_tagged_events()
print(f"Wczytano {len(events)} wydarzeń")


@asynccontextmanager
async def lifespan(app: FastAPI):
    global routing
    async with httpx.AsyncClient() as http:
        routing = RoutingService(http)
        yield


app = FastAPI(title="Gdansk na dzis API", lifespan=lifespan)


raw_origins = os.getenv("ALLOWED_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173")
allowed_origins = [origin.strip() for origin in raw_origins.split(",") if origin.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def root():
    return {"message": "API dziala. Dokumentacja pod /docs"}


@app.get("/health")
async def health_check():
    return {"status": "ok", "routing": await routing.status()}


# ---------- Trasy ----------

@app.get("/api/routes", response_model=RoutesResponse)
async def get_routes(
    from_lat: float, from_lon: float, to_lat: float, to_lon: float,
    modes: list[Mode] = Query(ALL_MODES, description="np. ?modes=walk&modes=transit"),
    time: datetime | None = Query(None, description="ISO 8601; bez strefy = czas polski; domyślnie teraz"),
    arrive_by: bool = Query(False, description="true: `time` to godzina dotarcia na miejsce"),
):
    """Trasa A→B dla wybranych trybów, z geometrią do narysowania na mapie."""
    return await routing.routes((from_lat, from_lon), (to_lat, to_lon), modes, time, arrive_by)


@app.post("/api/routes/compare", response_model=list[CompareRow])
async def compare_routes(request: CompareRequest):
    """Jeden punkt startowy → wiele miejsc. Same czasy, bez geometrii (lekka odpowiedź)."""
    return await routing.compare(request)


# ---------- Geokodowanie ----------

@app.get("/api/geocode", response_model=list[Place])
async def geocode(
    q: str = Query(min_length=2, description="adres, nazwa miejsca albo przystanku"),
    limit: int = Query(5, ge=1, le=20),
    near_lat: float | None = None, near_lon: float | None = None,
):
    """Adres → lista kandydatów ze współrzędnymi (do wyboru przez użytkownika)."""
    near = (near_lat, near_lon) if near_lat is not None and near_lon is not None else None
    try:
        return await routing.geocode(q, limit, near)
    except MotisUnavailable:
        raise HTTPException(503, "Serwer geokodowania niedostępny")
    except NoRoute as error:
        raise HTTPException(400, str(error))


@app.get("/api/geocode/reverse", response_model=list[Place])
async def reverse_geocode(lat: float, lon: float, limit: int = Query(3, ge=1, le=10)):
    """Współrzędne (np. klik na mapie) → najbliższe adresy."""
    try:
        return await routing.reverse_geocode(lat, lon, limit)
    except MotisUnavailable:
        raise HTTPException(503, "Serwer geokodowania niedostępny")
    except NoRoute as error:
        raise HTTPException(400, str(error))


@app.post("/api/geocode/batch", response_model=list[BatchGeocodeItem])
async def geocode_batch(request: BatchGeocodeRequest):
    """Import listy adresów. `needs_review=true` oznacza, że wynik trzeba potwierdzić ręcznie."""
    near = (request.near.lat, request.near.lon) if request.near else None
    return await routing.geocode_batch(request.queries, near)


# ---------- Wydarzenia ----------

@app.get("/api/events", response_model=list[Event])
def get_events(only_with_location: bool = False):
    """Wszystkie wczytane wydarzenia (podgląd danych ze scrapera)."""
    if not only_with_location:
        return events

    result = []
    for event in events:
        if event.lat is not None and event.lng is not None:
            result.append(event)
    return result


@app.get("/api/events/nearby", response_model=list[EventWithDistance])
def get_nearby_events(
    lat: float = Query(ge=-90, le=90, description="punkt startu: GPS albo kliknięcie na mapie"),
    lng: float = Query(ge=-180, le=180),
    radius_km: float | None = Query(None, gt=0, description="puste = bez limitu odległości"),
    limit: int = Query(20, ge=1, le=200),
    include_unknown: bool = Query(False, description="dołącz na końcu wydarzenia bez współrzędnych"),
):
    """Wydarzenia posortowane od najbliższego, z odległością w linii prostej (km)."""
    return events_by_distance(events, lat, lng, radius_km, limit, include_unknown)


@app.post("/api/recommendations")
def get_recommendations(
    request: RecommendationRequest,
) -> list[dict[str, Any]]:
    """Top wydarzenia dopasowane do tagów użytkownika i posortowane od najbliższych."""
    return recommend_events(
        tagged_events,
        request.tags,
        request.location.lat,
        request.location.lng,
        request.limit,
    )


@app.get("/api/voice/signed-url")
async def voice_signed_url() -> dict[str, str]:
    """Signed URL do rozmowy z agentem ElevenLabs (klucz API zostaje na serwerze).

    Samo wygenerowanie URL nie zużywa kredytów - liczy się dopiero rozmowa.
    URL wygasa po 15 minutach, więc frontend pobiera nowy przy każdej sesji.
    """
    api_key = os.getenv("ELEVENLABS_API_KEY")
    agent_id = os.getenv("ELEVENLABS_AGENT_ID")
    if not api_key or not agent_id:
        raise HTTPException(503, "Brak ELEVENLABS_API_KEY lub ELEVENLABS_AGENT_ID w .env")

    async with httpx.AsyncClient(timeout=10) as client:
        response = await client.get(
            "https://api.elevenlabs.io/v1/convai/conversation/get-signed-url",
            params={"agent_id": agent_id},
            headers={"xi-api-key": api_key},
        )
    if response.status_code != 200:
        raise HTTPException(502, f"ElevenLabs: HTTP {response.status_code} - {response.text[:200]}")
    return {"signed_url": response.json()["signed_url"]}
