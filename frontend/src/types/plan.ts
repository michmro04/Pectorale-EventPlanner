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
}

export interface PlanSessionData {
  events: BackendEventItem[]
  startLocation: UserLocation
  transportTag: string
  startTime: string
}

export interface RouteInfo {
  status: 'loading' | 'ready' | 'unavailable' | 'no_coords'
  durationMin?: number
  distanceKm?: number
  summary?: string
}