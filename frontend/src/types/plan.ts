export interface TransitLeg {
  from_location: string
  departure_time: string
  arrival_time: string
  duration_min: number
  mode_label: string
}

export interface RoadmapEvent {
  id: string
  start_time: string
  end_time: string
  title: string
  category: string
  location_name: string
  address: string
  lat: number | null
  lng: number | null
  price: string
  accessibility: string
  is_indoor: boolean
  source_url: string
  transit_before: TransitLeg
}

export interface DayPlanResponse {
  plan_id: string
  date_label: string
  start_time: string
  start_location: string
  start_lat: number | null
  start_lng: number | null
  events: RoadmapEvent[]
}