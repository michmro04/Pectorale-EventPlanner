from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field

Mode = Literal["walk", "bike", "car", "transit"]
ALL_MODES: list[Mode] = ["walk", "bike", "transit", "car"]


class Point(BaseModel):
    lat: float = Field(ge=-90, le=90)
    lon: float = Field(ge=-180, le=180)


# ---------- Trasy ----------

class Leg(BaseModel):
    mode: str                      # WALK, BIKE, CAR, TRAM, BUS, SUBURBAN, RAIL...
    from_name: str
    to_name: str
    start_time: datetime
    end_time: datetime
    duration_min: int
    distance_m: float | None = None
    line: str | None = None        # np. "8", "N1", "SKM"
    headsign: str | None = None    # kierunek
    agency: str | None = None
    route_color: str | None = None  # hex bez '#', jeśli przewoźnik podaje
    geometry: list[list[float]] = []  # [[lat, lon], ...]


class RouteOption(BaseModel):
    mode: Mode
    source: str                    # "motis" (lokalny) albo "transitous" (fallback)
    duration_min: int
    start_time: datetime | None = None
    end_time: datetime | None = None
    distance_km: float | None = None
    transfers: int | None = None
    walk_min: int | None = None    # łączny czas pieszo w trasie komunikacją
    geometry: list[list[float]] = []  # cała trasa sklejona z odcinków
    legs: list[Leg] = []


class RoutesResponse(BaseModel):
    routes: list[RouteOption]
    # tryb -> powód, dla którego nie ma trasy (np. brak połączeń w nocy)
    unavailable: dict[str, str] = {}


class CompareDestination(Point):
    id: str
    name: str | None = None


class CompareRequest(BaseModel):
    origin: Point
    destinations: list[CompareDestination] = Field(min_length=1, max_length=50)
    modes: list[Mode] = ALL_MODES
    time: datetime | None = None   # domyślnie teraz; bez strefy = czas polski
    arrive_by: bool = False        # True: "chcę być na miejscu o `time`"


class ModeSummary(BaseModel):
    duration_min: int
    distance_km: float | None = None
    transfers: int | None = None
    start_time: datetime | None = None
    end_time: datetime | None = None


class CompareRow(BaseModel):
    destination_id: str
    name: str | None = None
    results: dict[str, ModeSummary | None]  # tryb -> wynik albo None
    unavailable: dict[str, str] = {}


# ---------- Geokodowanie ----------

class Place(BaseModel):
    name: str
    type: str                      # ADDRESS, PLACE, STOP
    lat: float
    lon: float
    street: str | None = None
    house_number: str | None = None
    city: str | None = None
    zip: str | None = None
    label: str                     # gotowy tekst do wyświetlenia
    score: float | None = None


class BatchGeocodeRequest(BaseModel):
    queries: list[str] = Field(min_length=1, max_length=200)
    near: Point | None = None      # opcjonalne "preferuj wyniki blisko tego punktu"


class BatchGeocodeItem(BaseModel):
    query: str
    best: Place | None
    candidates: list[Place]
    needs_review: bool             # True: brak wyniku albo kilka równie pasujących miejsc


# ---------- Wydarzenia ----------

class Event(BaseModel):
    id: str
    title: str
    category: str
    address: str | None = None
    lat: float | None = None
    lng: float | None = None
    start_time: str | None = None   # "18:00", None = brak godziny
    end_time: str | None = None     # tylko gdy źródło podaje zakres, np. "12:00 - 18:00"
    price_min: float | None = None  # 0 = za darmo, None = nieznana
    price_label: str                # tekst do wyświetlenia: "0 zł", "od 25 zł", "brak danych"


class EventWithDistance(Event):
    distance_km: float | None = None  # w linii prostej; None = wydarzenie bez współrzędnych


class RecommendationLocation(BaseModel):
    lat: float = Field(ge=-90, le=90)
    lng: float = Field(ge=-180, le=180)


class RecommendationRequest(BaseModel):
    tags: list[str] = Field(min_length=1)
    location: RecommendationLocation
    limit: int = Field(default=5, ge=1, le=50)
