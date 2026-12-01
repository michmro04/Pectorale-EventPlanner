export interface TransitLeg {
  from_location: string   // np. "Zaspa" (lub poprzednie wydarzenie w przyszłości)
  departure_time: string  // godzina wyjścia, np. "12:00"
  arrival_time: string    // godzina dotarcia, np. "12:20"
  duration_min: number    // czas przejazdu/dojścia w minutach
  mode_label: string      // np. "Pieszo (12 min)" lub "Tramwaj 8 (15 min)"
}

export interface RoadmapEvent {
  id: string
  start_time: string
  end_time: string
  title: string
  category: string
  location_name: string
  address: string
  distance_km: number | null  // odległość wyliczona przez backend (null -> "brak danych")
  price: string               // np. "0 zł", "25 zł" lub "brak danych"
  accessibility: string       // np. "Wejście bez schodów, toaleta" lub "brak danych"
  is_indoor: boolean
  source_url: string
  transit_before: TransitLeg
}

export interface DayPlanResponse {
  plan_id: string
  date_label: string
  start_time: string
  start_location: string
  events: RoadmapEvent[]      // na razie 1 element, docelowo lista na cały dzień
}