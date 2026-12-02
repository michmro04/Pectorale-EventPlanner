import type { UserLocation } from '../components/AddressPicker'

export interface BackendEventItem {
  Title: string
  Hour: string
  Address: string
  Coordinates: [number, number] | null
  Description: string
  Offers: string
  Category: string
  Tags: string[]
  score: number
  url?: string                 // link do strony wydarzenia (trojmiasto.pl / UG) – z backendu
}

export interface PlanSessionData {
  events: BackendEventItem[]
  startLocation: UserLocation
  transportTag: string
  startTime: string
  dayTag?: string              // 'dzis' | 'jutro' – do wyliczenia daty wydarzenia
  tags?: string[]              // tagi z ankiety/formularza – do edycji wyborów na ekranie wyniku
}

export interface RouteLeg {
  mode: string                  // WALK, BIKE, CAR, TRAM, BUS, SUBURBAN, RAIL...
  fromName: string
  toName: string
  startTime: string             // "17:28"
  endTime: string
  durationMin: number
  distanceM: number | null
  line: string | null           // np. "8", "N1"
  headsign: string | null       // kierunek
  routeColor: string | null     // hex bez '#'
  geometry: [number, number][]
}

export interface RouteInfo {
  status: 'loading' | 'ready' | 'unavailable' | 'no_coords'
  durationMin?: number
  distanceKm?: number
  summary?: string
  departureTime?: string        // godzina wyjścia z punktu startu, "17:28"
  arrivalTime?: string          // godzina dotarcia na miejsce
  transfers?: number
  walkMin?: number
  legs?: RouteLeg[]
  reason?: string               // powód braku trasy (z backendu)
  geometry?: [number, number][] // cała trasa [lat, lng]
}