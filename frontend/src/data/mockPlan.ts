import type { DayPlanResponse } from '../types/plan'

export const MOCK_DAY_PLAN: DayPlanResponse = {
  plan_id: 'demo-1',
  date_label: 'Dzisiaj',
  start_time: '12:00',
  start_location: 'Zaspa',
  events: [
    {
      id: 'ev-1',
      start_time: '12:20',
      end_time: '14:00',
      title: 'Wystawa lokalnej grafiki i warsztaty otwarte',
      category: 'Kultura',
      location_name: 'GAK Plama',
      address: 'ul. Pilotów 11, Gdańsk Zaspa',
      distance_km: 0.5,
      price: '0 zł',
      accessibility: 'Wejście z poziomu chodnika, toaleta dostępna',
      is_indoor: true,
      source_url: 'https://gak.gda.pl',
      transit_before: {
        from_location: 'Zaspa',
        departure_time: '12:00',
        arrival_time: '12:20',
        duration_min: 12,
        mode_label: 'Pieszo (12 min)',
      },
    },
  ],
}