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

const TRANSPORT_TO_ROUTE_MODE: Record<string, string> = {
  transport_pieszo: 'walk',
  transport_rower: 'bike',
  transport_komunikacja: 'transit',
  transport_auto: 'car',
}

export async function fetchRouteForEvent(
  from: UserLocation,
  toCoords: [number, number] | null,
  transportTag: string,
  signal?: AbortSignal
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

  try {
    const response = await fetch(`${API_URL}/api/routes?${params.toString()}`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal,
    })

    if (!response.ok) {
      return { status: 'unavailable' }
    }

    const data = (await response.json()) as {
      routes?: Array<{ duration_min?: number; duration_s?: number; distance_m?: number; distance_km?: number }>
    }
    const first = data.routes?.[0]

    if (!first) {
      return { status: 'ready', summary: 'Trasa wyliczona przez backend' }
    }

    const durationMin =
      typeof first.duration_min === 'number'
        ? Math.round(first.duration_min)
        : typeof first.duration_s === 'number'
          ? Math.round(first.duration_s / 60)
          : undefined

    const distanceKm =
      typeof first.distance_km === 'number'
        ? Number(first.distance_km.toFixed(1))
        : typeof first.distance_m === 'number'
          ? Number((first.distance_m / 1000).toFixed(1))
          : undefined

    return {
      status: 'ready',
      durationMin,
      distanceKm,
    }
  } catch {
    return { status: 'unavailable' }
  }
}