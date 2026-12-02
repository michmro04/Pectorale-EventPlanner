import type { UserLocation } from '../components/AddressPicker'
import type { RouteInfo } from '../types/plan'

export const API_URL = (import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000').replace(/\/$/, '')

export async function postJsonToBackend<TResponse = unknown>(
  endpoint: string,
  payload: unknown,
  timeoutMs = 30000
): Promise<TResponse> {
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), timeoutMs)

  try {
    const response = await fetch(`${API_URL}${endpoint}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    })

    const text = await response.text()
    let parsed: unknown = null

    if (text) {
      try {
        parsed = JSON.parse(text)
      } catch {
        throw new Error(`Backend zwrócił niepoprawny format (nie-JSON), status ${response.status}`)
      }
    }

    if (!response.ok) {
      const detail =
        parsed && typeof parsed === 'object' && 'detail' in parsed
          ? JSON.stringify((parsed as { detail: unknown }).detail)
          : `Błąd serwera HTTP ${response.status}`
      throw new Error(detail)
    }

    if (parsed === null) {
      throw new Error('Backend zwrócił pustą odpowiedź.')
    }

    return parsed as TResponse
  } catch (err) {
    if ((err as Error).name === 'AbortError') {
      throw new Error('Przekroczono czas oczekiwania na odpowiedź backendu (30 s).')
    }
    if (err instanceof TypeError) {
      throw new Error(`Brak połączenia z backendem pod adresem ${API_URL}${endpoint}`)
    }
    throw err
  } finally {
    window.clearTimeout(timer)
  }
}

const GDANSK_CENTER = { lat: 54.372, lng: 18.612 }

/** Adres tekstowy -> współrzędne (pierwszy wynik). Bez wyniku: centrum Gdańska z podanym tekstem. */
export async function geocodeAddress(address: string): Promise<{ address: string; lat: number; lng: number }> {
  try {
    const params = new URLSearchParams({
      q: address,
      limit: '1',
      near_lat: String(GDANSK_CENTER.lat),
      near_lon: String(GDANSK_CENTER.lng),
    })
    const res = await fetch(`${API_URL}/api/geocode?${params}`)
    if (res.ok) {
      const places = (await res.json()) as { label: string; lat: number; lon: number }[]
      if (places[0]) return { address: places[0].label, lat: places[0].lat, lng: places[0].lon }
    }
  } catch {
    // brak geokodera -> centrum Gdańska
  }
  return { address, ...GDANSK_CENTER }
}

const TRANSPORT_TO_ROUTE_MODE: Record<string, string> = {
  transport_pieszo: 'walk',
  transport_rower: 'bike',
  transport_komunikacja: 'transit',
  transport_auto: 'car',
}

interface BackendRouteLeg {
  mode: string
  from_name: string
  to_name: string
  start_time: string
  end_time: string
  duration_min: number
  distance_m?: number | null
  line?: string | null
  headsign?: string | null
  route_color?: string | null
  geometry?: number[][]
}

interface BackendRouteOption {
  duration_min: number
  distance_km?: number | null
  start_time?: string | null
  end_time?: string | null
  transfers?: number | null
  walk_min?: number | null
  legs?: BackendRouteLeg[]
  geometry?: number[][]
}

interface BackendRoutesResponse {
  routes?: BackendRouteOption[]
  unavailable?: Record<string, string>
}

// Backend zwraca czasy jako "2026-12-01T17:28:00+01:00" (czas polski) -> bierzemy "17:28"
function toHourMinute(isoTime: string | null | undefined): string | undefined {
  if (!isoTime || isoTime.length < 16) return undefined
  return isoTime.slice(11, 16)
}

// Backend zwraca punkty jako [[lat, lng], ...] – sprawdzamy je i kopiujemy do naszego typu
function toLatLngList(points: number[][] | undefined): [number, number][] {
  const result: [number, number][] = []
  if (!points) return result
  for (const point of points) {
    if (point.length >= 2) {
      result.push([point[0], point[1]])
    }
  }
  return result
}

export async function fetchRouteForEvent(
  from: UserLocation,
  toCoords: [number, number] | null,
  transportTag: string,
  signal?: AbortSignal,
  arriveAt?: string | null,
  departAt?: string | null
): Promise<RouteInfo> {
  if (from.lat === null || from.lng === null || !toCoords) {
    return { status: 'no_coords' }
  }

  const mode = TRANSPORT_TO_ROUTE_MODE[transportTag] || 'transit'
  const params = new URLSearchParams({
    from_lat: String(from.lat),
    from_lon: String(from.lng),
    to_lat: String(toCoords[0]),
    to_lon: String(toCoords[1]),
    modes: mode,
  })
  // Godzina wydarzenia znana -> szukamy połączenia, które dowiezie przed czasem
  if (arriveAt) {
    params.set('time', arriveAt)
    params.set('arrive_by', 'true')
  } else if (departAt) {
    // Brak godziny wydarzenia -> wyjeżdżamy o godzinie wybranej przez użytkownika
    params.set('time', departAt)
  }

  try {
    const response = await fetch(`${API_URL}/api/routes?${params.toString()}`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal,
    })

    if (!response.ok) {
      return { status: 'unavailable', reason: `błąd serwera (HTTP ${response.status})` }
    }

    const data = (await response.json()) as BackendRoutesResponse
    const route = data.routes?.[0]

    if (!route) {
      return {
        status: 'unavailable',
        reason: data.unavailable?.[mode] || 'brak trasy dla wybranego środka transportu',
      }
    }

    const legs = (route.legs || []).map((leg) => ({
      mode: leg.mode,
      fromName: leg.from_name,
      toName: leg.to_name,
      startTime: toHourMinute(leg.start_time) || '',
      endTime: toHourMinute(leg.end_time) || '',
      durationMin: leg.duration_min,
      distanceM: leg.distance_m ?? null,
      line: leg.line ?? null,
      headsign: leg.headsign ?? null,
      routeColor: leg.route_color ?? null,
      geometry: toLatLngList(leg.geometry),
    }))

    return {
      status: 'ready',
      durationMin: Math.round(route.duration_min),
      distanceKm:
        typeof route.distance_km === 'number' ? Number(route.distance_km.toFixed(1)) : undefined,
      departureTime: toHourMinute(route.start_time),
      arrivalTime: toHourMinute(route.end_time),
      transfers: route.transfers ?? undefined,
      walkMin: route.walk_min ?? undefined,
      legs,
      geometry: toLatLngList(route.geometry),
    }
  } catch {
    return { status: 'unavailable', reason: 'brak połączenia z backendem' }
  }
}
