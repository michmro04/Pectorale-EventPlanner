import { useState } from 'react'
import { ArrowLeft, Calendar, Check, Clock, Coins, Compass, Loader2, Sparkles } from 'lucide-react'
import { AddressPicker, type UserLocation } from './AddressPicker'

export interface KnownPlanPayload {
  mode: 'known'
  day: 'dzis' | 'jutro'
  start_time: string
  end_time: string
  location: UserLocation
  budget_pln: number
  transport: string
  environment: 'any' | 'indoor' | 'outdoor'
  interests: string[]
  keyword: string
  tags: string[]
}

interface KnownFormProps {
  onBackToStart: () => void
  onComplete: (backendResponse: unknown) => void
}

const INTEREST_OPTIONS = [
  { id: 'kultura', label: 'Kultura i wystawy', tags: ['spokojnie', 'widz'] },
  { id: 'muzyka', label: 'Koncerty i muzyka', tags: ['widz'] },
  { id: 'warsztaty', label: 'Warsztaty i rękodzieło', tags: ['uczestnik'] },
  { id: 'sport', label: 'Sport i ruch', tags: ['aktywnie'] },
  { id: 'spacer', label: 'Spacer i zwiedzanie', tags: ['aktywnie', 'outdoor'] },
  { id: 'integracja', label: 'Spotkania i gry (ludzie)', tags: ['uczestnik', 'grupa'] },
]

const TRANSPORT_OPTIONS = [
  { id: 'transport_komunikacja', label: 'Komunikacja miejska' },
  { id: 'transport_pieszo', label: 'Pieszo' },
  { id: 'transport_rower', label: 'Rower' },
  { id: 'transport_auto', label: 'Auto' },
]

const EXTRA_NEEDS = [
  { id: 'dostepnosc', label: 'Bez barier (winda, mało chodzenia, toaleta)' },
  { id: 'z_dziecmi', label: 'Idę z dziećmi' },
  { id: 'wozek', label: 'Miejsce na wózek' },
  { id: 'jezyk_obcy', label: 'Wydarzenia w języku EN / UA' },
  { id: 'wiek_60_plus', label: 'Oferta przyjazna seniorom (60+)' },
]

function buildTagsFromForm(params: {
  day: 'dzis' | 'jutro'
  startTime: string
  endTime: string
  budgetPln: number
  transport: string
  environment: 'any' | 'indoor' | 'outdoor'
  interests: string[]
  extras: string[]
}): string[] {
  const tags = new Set<string>([params.day, params.transport])

  const startHour = Number(params.startTime.split(':')[0] ?? 12)
  const endHour = Number(params.endTime.split(':')[0] ?? 18)
  if (startHour < 13) tags.add('rano')
  else if (startHour < 17) tags.add('popoludnie')
  else tags.add('wieczor')

  const durationHours = Math.max(1, endHour - startHour)
  tags.add(durationHours < 4 ? 'czas_krotki' : 'czas_dlugi')

  if (params.budgetPln === 0) {
    tags.add('darmowe')
  } else {
    tags.add('platne')
    tags.add(params.budgetPln <= 30 ? 'tanie' : 'drogie')
  }

  if (params.environment !== 'any') {
    tags.add(params.environment)
  }

  for (const interestId of params.interests) {
    const found = INTEREST_OPTIONS.find((item) => item.id === interestId)
    found?.tags.forEach((t) => tags.add(t))
  }

  params.extras.forEach((t) => tags.add(t))

  return Array.from(tags)
}

export function KnownForm({ onBackToStart, onComplete }: KnownFormProps) {
  const [day, setDay] = useState<'dzis' | 'jutro'>('dzis')
  const [startTime, setStartTime] = useState('14:00')
  const [endTime, setEndTime] = useState('19:00')
  const [location, setLocation] = useState<UserLocation>({ address: '', lat: null, lng: null })
  const [budgetPln, setBudgetPln] = useState<number>(30)
  const [transport, setTransport] = useState<string>('transport_komunikacja')
  const [environment, setEnvironment] = useState<'any' | 'indoor' | 'outdoor'>('any')
  const [selectedInterests, setSelectedInterests] = useState<string[]>(['kultura'])
  const [selectedExtras, setSelectedExtras] = useState<string[]>([])
  const [keyword, setKeyword] = useState('')

  const [formError, setFormError] = useState<string | null>(null)
  const [locationError, setLocationError] = useState<string | null>(null)
  const [isSending, setIsSending] = useState(false)

  const toggleItem = (list: string[], value: string, setter: (next: string[]) => void) => {
    setter(list.includes(value) ? list.filter((x) => x !== value) : [...list, value])
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!location.address.trim() && location.lat === null) {
      setLocationError('Podaj punkt startu (wpisz adres z listy, kliknij na mapie lub użyj GPS).')
      return
    }

    if (startTime >= endTime) {
      setFormError('Godzina zakończenia musi być późniejsza niż godzina startu.')
      return
    }

    setLocationError(null)
    setFormError(null)

    const payload: KnownPlanPayload = {
      mode: 'known',
      day,
      start_time: startTime,
      end_time: endTime,
      location,
      budget_pln: budgetPln,
      transport,
      environment,
      interests: selectedInterests,
      keyword: keyword.trim(),
      tags: buildTagsFromForm({
        day,
        startTime,
        endTime,
        budgetPln,
        transport,
        environment,
        interests: selectedInterests,
        extras: selectedExtras,
      }),
    }

    setIsSending(true)
    const API_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'
    console.log('Wysyłam JSON z formularza:', payload)

    try {
      const response = await fetch(`${API_URL}/api/plan/custom`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      const responseData = await response.json().catch(() => null)

      if (!response.ok) {
        const detail = responseData?.detail ? JSON.stringify(responseData.detail) : response.statusText
        throw new Error(`Błąd serwera (${response.status}): ${detail}`)
      }

      console.log('Odebrano JSON z backendu (/api/plan/custom):', responseData)
      onComplete(responseData)
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Nie udało się połączyć z backendem. Sprawdź, czy serwer działa.'
      setFormError(msg)
    } finally {
      setIsSending(false)
    }
  }

  return (
    <div className="mx-auto min-h-screen max-w-4xl px-4 py-8 sm:px-8">
      <button
        type="button"
        onClick={onBackToStart}
        className="mb-6 inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-muted hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" />
        Wróć do wyboru ścieżki
      </button>

      <div className="mb-8">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-accent-soft px-3.5 py-1 text-xs font-bold text-accent">
          <Compass className="h-3.5 w-3.5" />
          Konfigurator planu
        </span>
        <h1 className="mt-2 text-2xl font-bold sm:text-4xl">Ustal parametry swojego wyjścia</h1>
        <p className="mt-1 text-muted">
          Podaj ramy czasowe, punkt startu i budżet — dobierzemy konkretne wydarzenie i dojazd.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-6">
        <section className="rounded-2xl border-2 border-border bg-surface p-5 sm:p-6">
          <h2 className="mb-4 flex items-center gap-2 text-lg font-bold">
            <Calendar className="h-5 w-5 text-accent" />
            1. Kiedy i w jakich godzinach?
          </h2>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <span className="mb-1.5 block text-xs font-semibold text-muted">Dzień</span>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { id: 'dzis', label: 'Dzisiaj' },
                    { id: 'jutro', label: 'Jutro' },
                  ] as const
                ).map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setDay(d.id)}
                    className={`cursor-pointer rounded-xl border-2 py-2.5 text-sm font-bold transition ${
                      day === d.id
                        ? 'border-accent bg-accent text-white'
                        : 'border-border bg-bg text-ink hover:border-accent'
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="start-time" className="mb-1.5 block text-xs font-semibold text-muted">
                Start od godziny
              </label>
              <div className="relative">
                <Clock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-accent" />
                <input
                  id="start-time"
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="w-full rounded-xl border border-border bg-bg py-2.5 pr-3 pl-10 text-base font-semibold outline-none focus:border-accent"
                />
              </div>
            </div>

            <div>
              <label htmlFor="end-time" className="mb-1.5 block text-xs font-semibold text-muted">
                Wolny czas do
              </label>
              <div className="relative">
                <Clock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-accent" />
                <input
                  id="end-time"
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="w-full rounded-xl border border-border bg-bg py-2.5 pr-3 pl-10 text-base font-semibold outline-none focus:border-accent"
                />
              </div>
            </div>
          </div>
        </section>

        <AddressPicker
          value={location}
          error={locationError}
          onChange={(nextLoc) => {
            setLocationError(null)
            setLocation(nextLoc)
          }}
        />

        <section className="rounded-2xl border-2 border-border bg-surface p-5 sm:p-6">
          <h2 className="mb-4 flex items-center gap-2 text-lg font-bold">
            <Coins className="h-5 w-5 text-accent" />
            3. Budżet i sposób poruszania się
          </h2>

          <div className="grid gap-6 md:grid-cols-2">
            <div>
              <div className="mb-2 flex items-center justify-between">
                <label htmlFor="budget-range" className="text-xs font-semibold text-muted">
                  Maksymalny budżet na osobę
                </label>
                <span className="rounded-lg bg-accent-soft px-2.5 py-1 text-sm font-bold text-accent">
                  {budgetPln === 0 ? '0 zł (tylko darmowe)' : `do ${budgetPln} zł`}
                </span>
              </div>

              <input
                id="budget-range"
                type="range"
                min={0}
                max={200}
                step={10}
                value={budgetPln}
                onChange={(e) => setBudgetPln(Number(e.target.value))}
                className="w-full cursor-pointer accent-teal-700"
              />

              <div className="mt-2 flex flex-wrap gap-2">
                {[0, 20, 50, 100, 200].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setBudgetPln(preset)}
                    className={`cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                      budgetPln === preset
                        ? 'border-accent bg-accent text-white'
                        : 'border-border bg-bg text-ink hover:border-accent'
                    }`}
                  >
                    {preset === 0 ? '0 zł' : `${preset} zł`}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="mb-2 block text-xs font-semibold text-muted">Środek transportu</span>
              <div className="grid grid-cols-2 gap-2">
                {TRANSPORT_OPTIONS.map((t) => {
                  const active = transport === t.id
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setTransport(t.id)}
                      className={`cursor-pointer rounded-xl border-2 px-3 py-2.5 text-left text-xs font-bold transition sm:text-sm ${
                        active
                          ? 'border-accent bg-accent-soft/60 text-accent'
                          : 'border-border bg-bg text-ink hover:border-accent'
                      }`}
                    >
                      {t.label}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        </section>

        <section className="rounded-2xl border-2 border-border bg-surface p-5 sm:p-6">
          <h2 className="mb-4 flex items-center gap-2 text-lg font-bold">
            <Sparkles className="h-5 w-5 text-accent" />
            4. Co Cię interesuje?
          </h2>

          <div className="grid gap-2.5 sm:grid-cols-2 md:grid-cols-3">
            {INTEREST_OPTIONS.map((item) => {
              const selected = selectedInterests.includes(item.id)
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => toggleItem(selectedInterests, item.id, setSelectedInterests)}
                  className={`flex cursor-pointer items-center justify-between rounded-xl border-2 px-4 py-3 text-left text-sm font-bold transition ${
                    selected
                      ? 'border-accent bg-accent-soft/60 text-accent'
                      : 'border-border bg-bg text-ink hover:border-accent'
                  }`}
                >
                  <span>{item.label}</span>
                  {selected && <Check className="h-4 w-4 shrink-0" />}
                </button>
              )
            })}
          </div>

          <div className="mt-5">
            <span className="mb-2 block text-xs font-semibold text-muted">Otoczenie</span>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: 'any', label: 'Obojętnie' },
                  { id: 'indoor', label: 'Pod dachem (w środku)' },
                  { id: 'outdoor', label: 'Na świeżym powietrzu' },
                ] as const
              ).map((env) => (
                <button
                  key={env.id}
                  type="button"
                  onClick={() => setEnvironment(env.id)}
                  className={`cursor-pointer rounded-full border px-4 py-1.5 text-xs font-semibold transition ${
                    environment === env.id
                      ? 'border-accent bg-accent text-white'
                      : 'border-border bg-bg text-ink hover:border-accent'
                  }`}
                >
                  {env.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-5">
            <span className="mb-2 block text-xs font-semibold text-muted">
              Dodatkowe potrzeby i dostępność
            </span>
            <div className="flex flex-wrap gap-2">
              {EXTRA_NEEDS.map((extra) => {
                const active = selectedExtras.includes(extra.id)
                return (
                  <button
                    key={extra.id}
                    type="button"
                    onClick={() => toggleItem(selectedExtras, extra.id, setSelectedExtras)}
                    className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                      active
                        ? 'border-accent bg-accent text-white'
                        : 'border-border bg-bg text-ink hover:border-accent'
                    }`}
                  >
                    {extra.label}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="mt-5">
            <label htmlFor="custom-keyword" className="mb-1.5 block text-xs font-semibold text-muted">
              Szukasz czegoś konkretnego? (opcjonalnie)
            </label>
            <input
              id="custom-keyword"
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="np. koncert jazzowy, planszówki, teatr, bieganie..."
              className="w-full rounded-xl border border-border bg-bg px-4 py-2.5 text-sm outline-none focus:border-accent"
            />
          </div>
        </section>

        {formError && (
          <div className="rounded-2xl border-2 border-red-500/60 bg-red-500/10 p-4 text-sm font-medium text-red-600 dark:text-red-300">
            {formError}
          </div>
        )}

        <button
          type="submit"
          disabled={isSending}
          className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-accent py-4 text-base font-bold text-white shadow-md transition hover:opacity-95 disabled:opacity-50 sm:text-lg"
        >
          {isSending && <Loader2 className="h-5 w-5 animate-spin" />}
          {isSending ? 'Czekam na odpowiedź z backendu...' : 'Pokaż moją propozycję na dziś →'}
        </button>
      </form>
    </div>
  )
}