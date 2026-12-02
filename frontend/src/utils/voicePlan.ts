// Logika agenta głosowego: zbiera preferencje z narzędzia `set_preferences`
// i na `submit_preferences` pobiera rekomendacje tak samo jak formularz KnownForm.
import {
  buildTagsFromForm,
  EXTRA_NEEDS,
  INTEREST_OPTIONS,
  TRANSPORT_OPTIONS,
} from '../components/KnownForm'
import type { VoicePreferences } from '../components/VoiceAssistant'
import type { BackendEventItem, PlanSessionData } from '../types/plan'
import { API_URL, postJsonToBackend } from './apiClient'

const GDANSK_CENTER = { lat: 54.372, lng: 18.612 }
const REQUIRED: (keyof VoicePreferences)[] = ['day', 'start_time', 'end_time', 'address']
const KNOWN_FIELDS: (keyof VoicePreferences)[] = [
  'day', 'start_time', 'end_time', 'address', 'budget_pln',
  'transport', 'environment', 'interests', 'extras', 'keyword',
]

const isTime = (v: unknown) => typeof v === 'string' && /^\d{2}:\d{2}$/.test(v)
const pad = (v: string) => v

/**
 * Normalizuje godzinę od agenta do "HH:MM".
 * Akceptuje: 16, "16", "16:00", "16.30", "16:00:00", "4 PM", "4:30pm", "o 16", "16h".
 */
export function normalizeTime(value: unknown): string | undefined {
  if (value === undefined || value === null || value === '') return undefined
  const text = String(value).trim().toLowerCase()
  const match = text.match(/(\d{1,2})(?:\s*[:.h]\s*(\d{2}))?/)
  if (!match) return undefined
  let hour = Number(match[1])
  const minute = Number(match[2] ?? 0)
  if (/p\.?\s*m/.test(text) && hour < 12) hour += 12
  if (/a\.?\s*m/.test(text) && hour === 12) hour = 0
  if (hour > 23 || minute > 59) return undefined
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`
}

/** Normalizuje dzień: akceptuje dzis/dziś/today/сьогодні i jutro/tomorrow/завтра. */
function normalizeDay(value: unknown): string | undefined {
  if (!value) return undefined
  const text = String(value).trim().toLowerCase()
  if (/jutr|tomorrow|завтр/.test(text)) return 'jutro'
  if (/dzi|today|сьогодн/.test(text)) return 'dzis'
  return text
}

function splitIds(value: string | undefined, allowed: { id: string }[]): string[] {
  if (!value) return []
  const ids = new Set(allowed.map((o) => o.id))
  return value
    .split(',')
    .map((s) => s.trim())
    .filter((s) => ids.has(s))
}

/** Dokleja nowe pola od agenta do już zebranych (puste wartości pomija). */
export function mergePreferences(current: VoicePreferences, incoming: VoicePreferences): VoicePreferences {
  const next = { ...current }
  const unknown = Object.keys(incoming ?? {}).filter((k) => !KNOWN_FIELDS.includes(k as keyof VoicePreferences))
  if (unknown.length) console.warn('[voice] pominięte nieznane pola:', unknown)
  for (const [key, value] of Object.entries(incoming ?? {})) {
    if (value === undefined || value === null || value === '') continue
    if (!KNOWN_FIELDS.includes(key as keyof VoicePreferences)) continue
    ;(next as Record<string, unknown>)[key] = value
  }
  // Ujednolicenie formatów, które model podaje różnie
  // Nieczytelna godzina -> zostaje poprzednia poprawna wartość (albo brak, wtedy agent dopyta)
  if (incoming?.start_time !== undefined) next.start_time = normalizeTime(incoming.start_time) ?? current.start_time
  if (incoming?.end_time !== undefined) next.end_time = normalizeTime(incoming.end_time) ?? current.end_time
  if (incoming?.day !== undefined) next.day = normalizeDay(incoming.day) ?? current.day
  if (next.budget_pln !== undefined) next.budget_pln = Number(String(next.budget_pln).replace(/[^\d.]/g, '')) || 0
  return next
}

/** Odpowiedź dla agenta: co już wiemy i o co jeszcze zapytać. */
export function describeProgress(prefs: VoicePreferences): string {
  const problems: string[] = []
  if (prefs.day && !['dzis', 'jutro'].includes(prefs.day)) problems.push('day must be "dzis" or "jutro"')
  if (prefs.start_time && prefs.end_time && prefs.start_time >= prefs.end_time)
    problems.push(`start_time (${prefs.start_time}) must be earlier than end_time (${prefs.end_time}) - ask the user`)
  if (prefs.transport && !TRANSPORT_OPTIONS.some((t) => t.id === prefs.transport))
    problems.push('transport id is invalid')

  const missing = REQUIRED.filter((k) => !prefs[k])
  const optionalMissing = (['budget_pln', 'transport', 'interests'] as const).filter(
    (k) => prefs[k] === undefined
  )

  return [
    `Saved: ${JSON.stringify(prefs)}.`,
    problems.length ? `Fix: ${problems.join('; ')}.` : '',
    missing.length ? `Still required: ${missing.join(', ')}.` : 'All required fields are set.',
    optionalMissing.length ? `Optional, worth asking: ${optionalMissing.join(', ')}.` : '',
  ]
    .filter(Boolean)
    .join(' ')
}

async function geocode(address: string): Promise<{ address: string; lat: number; lng: number }> {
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

/**
 * Pobiera rekomendacje dla zebranych preferencji.
 * Zwraca sesję do wyświetlenia oraz tekst dla agenta (lista wydarzeń do przeczytania).
 */
export async function fetchPlanFromVoice(
  prefs: VoicePreferences
): Promise<{ session: PlanSessionData | null; agentReply: string }> {
  const missing = REQUIRED.filter((k) => !prefs[k])
  if (missing.length) {
    return { session: null, agentReply: `Cannot search yet. Still required: ${missing.join(', ')}.` }
  }

  const day = prefs.day === 'jutro' ? 'jutro' : 'dzis'
  const startTime = pad(prefs.start_time!)
  const endTime = pad(prefs.end_time!)
  if (!isTime(startTime) || !isTime(endTime) || startTime >= endTime) {
    return { session: null, agentReply: 'start_time must be earlier than end_time (HH:MM). Ask the user again.' }
  }

  const transport = TRANSPORT_OPTIONS.some((t) => t.id === prefs.transport)
    ? prefs.transport!
    : 'transport_komunikacja'
  const environment = (['indoor', 'outdoor'].includes(prefs.environment ?? '') ? prefs.environment : 'any') as
    | 'any'
    | 'indoor'
    | 'outdoor'
  const budgetPln = Math.max(0, Number(prefs.budget_pln ?? 50) || 0)
  const interests = splitIds(prefs.interests, INTEREST_OPTIONS)
  const extras = splitIds(prefs.extras, EXTRA_NEEDS)
  const location = await geocode(prefs.address!)

  const tags = buildTagsFromForm({
    day,
    startTime,
    endTime,
    budgetPln,
    transport,
    environment,
    interests,
    extras,
  })

  const payload = {
    mode: 'known',
    day,
    start_time: startTime,
    end_time: endTime,
    location,
    budget_pln: budgetPln,
    transport,
    environment,
    interests,
    keyword: prefs.keyword?.trim() ?? '',
    tags,
    limit: 5,
  }
  console.log('[voice] wysyłam na /api/recommendations:', payload)

  const events = await postJsonToBackend<BackendEventItem[]>('/api/recommendations', payload)

  if (!events.length) {
    return {
      session: null,
      agentReply: 'No matching events found. Suggest relaxing the budget, time window or interests, then search again.',
    }
  }

  const list = events
    .map((e, i) => `${i + 1}. ${e.Title} – ${e.Hour || 'time unknown'}, ${e.Address || 'address unknown'}, ${e.Offers || ''}`)
    .join('\n')

  return {
    session: { events, startLocation: location, transportTag: transport, startTime, dayTag: day, tags },
    agentReply: `Found ${events.length} events, now shown on screen as a day plan:\n${list}\nBriefly present them to the user (titles and times), in the user's language.`,
  }
}
