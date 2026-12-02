import { useRef, useState } from 'react'
import { ArrowLeft, Calendar, Check, Clock, Coins, Loader2 } from 'lucide-react'
import { AddressPicker, type UserLocation } from './AddressPicker'
import { geocodeAddress, postJsonToBackend } from '../utils/apiClient'
import { useVoiceControls } from '../utils/voiceBridge'
import type { BackendEventItem, PlanSessionData } from '../types/plan'
import { useLanguage } from '../i18n/LanguageContext'
import { HanseaticCompassIcon, NeptuneTridentIcon } from './GdanskMotifs'

interface KnownFormProps {
  onBackToStart: () => void
  onComplete: (sessionData: PlanSessionData) => void
}

export const INTEREST_OPTIONS = [
  { id: 'kultura', label: 'Kultura i wystawy', labelUk: 'Культура та виставки', labelEn: 'Culture & exhibitions', tags: ['spokojnie', 'widz'] },
  { id: 'muzyka', label: 'Koncerty i muzyka', labelUk: 'Концерти та музика', labelEn: 'Concerts & music', tags: ['widz'] },
  { id: 'warsztaty', label: 'Warsztaty i rękodzieło', labelUk: 'Майстер-класи та рукоділля', labelEn: 'Workshops & crafts', tags: ['uczestnik'] },
  { id: 'sport', label: 'Sport i ruch', labelUk: 'Спорт і рух', labelEn: 'Sports & fitness', tags: ['aktywnie'] },
  { id: 'spacer', label: 'Spacer i zwiedzanie', labelUk: 'Прогулянки та екскурсії', labelEn: 'Walking & sightseeing', tags: ['aktywnie', 'outdoor'] },
  { id: 'integracja', label: 'Spotkania i gry (ludzie)', labelUk: 'Зустрічі та настільні ігри', labelEn: 'Meetups & board games', tags: ['uczestnik', 'grupa'] },
]

export const TRANSPORT_OPTIONS = [
  { id: 'transport_komunikacja', label: 'Komunikacja miejska', labelUk: 'Громадський транспорт', labelEn: 'Public transit' },
  { id: 'transport_pieszo', label: 'Pieszo', labelUk: 'Пішки', labelEn: 'On foot' },
  { id: 'transport_rower', label: 'Rower', labelUk: 'Велосипед', labelEn: 'Bike' },
  { id: 'transport_auto', label: 'Auto', labelUk: 'Авто', labelEn: 'Car' },
]

export const EXTRA_NEEDS = [
  { id: 'dostepnosc', label: 'Bez barier (winda, mało chodzenia, toaleta)', labelUk: 'Без бар’єрів (ліфт, мало ходьби, туалет)', labelEn: 'Step-free (elevator, little walking, toilet)' },
  { id: 'z_dziecmi', label: 'Idę z dziećmi', labelUk: 'Іду з дітьми', labelEn: 'Going with kids' },
  { id: 'wozek', label: 'Miejsce na wózek', labelUk: 'Місце для дитячого візка', labelEn: 'Stroller access' },
  { id: 'jezyk_obcy', label: 'Wydarzenia w języku EN / UA', labelUk: 'Події мовою EN / UA', labelEn: 'Events in EN / UA' },
  { id: 'wiek_60_plus', label: 'Oferta przyjazna seniorom (60+)', labelUk: 'Події для старших людей (60+)', labelEn: 'Senior-friendly (60+)' },
]

export function buildTagsFromForm(params: {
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
    tags.add(params.budgetPln <= 50 ? 'tanie' : 'drogie')
  }

  if (params.environment !== 'any') {
    tags.add(params.environment)
  }

  for (const interestId of params.interests) {
    const found = INTEREST_OPTIONS.find((item) => item.id === interestId)
    found?.tags.forEach((tag) => tags.add(tag))
  }

  params.extras.forEach((tag) => tags.add(tag))

  return Array.from(tags)
}

export function KnownForm({ onBackToStart, onComplete }: KnownFormProps) {
  const { lang, t } = useLanguage()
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

  // Sterowanie głosowe: agent wypełnia formularz na żywo i może go wysłać
  const formRef = useRef<HTMLFormElement>(null)
  const voiceAddressRef = useRef('')
  useVoiceControls('form', {
    apply: async (value) => {
      let p: Record<string, unknown> = {}
      try {
        p = JSON.parse(value ?? '{}')
      } catch {
        return 'Invalid data.'
      }
      if (p.day === 'dzis' || p.day === 'jutro') setDay(p.day)
      if (typeof p.start_time === 'string') setStartTime(p.start_time)
      if (typeof p.end_time === 'string') setEndTime(p.end_time)
      if (p.budget_pln !== undefined) setBudgetPln(Math.min(200, Math.max(0, Number(p.budget_pln) || 0)))
      if (typeof p.transport === 'string' && TRANSPORT_OPTIONS.some((t) => t.id === p.transport)) setTransport(p.transport)
      if (p.environment === 'any' || p.environment === 'indoor' || p.environment === 'outdoor') setEnvironment(p.environment)
      const ids = (v: unknown, allowed: { id: string }[]) =>
        String(v).split(',').map((s) => s.trim()).filter((s) => allowed.some((o) => o.id === s))
      if (p.interests) setSelectedInterests(ids(p.interests, INTEREST_OPTIONS))
      if (p.extras) setSelectedExtras(ids(p.extras, EXTRA_NEEDS))
      if (typeof p.keyword === 'string') setKeyword(p.keyword)
      if (typeof p.address === 'string' && p.address !== voiceAddressRef.current) {
        voiceAddressRef.current = p.address
        setLocationError(null)
        setLocation(await geocodeAddress(p.address))
      }
      setFormError(null)
      return 'The form on screen was updated.'
    },
    submit: () => {
      formRef.current?.requestSubmit()
      return 'The form was submitted; the results screen opens when events are found.'
    },
  })

  const toggleItem = (list: string[], value: string, setter: (next: string[]) => void) => {
    setter(list.includes(value) ? list.filter((x) => x !== value) : [...list, value])
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!location.address.trim() && location.lat === null) {
      setLocationError(t.locationRequiredForm)
      return
    }

    if (startTime >= endTime) {
      setFormError(t.timeError)
      return
    }

    setLocationError(null)
    setFormError(null)

    const tags = buildTagsFromForm({
      day,
      startTime,
      endTime,
      budgetPln,
      transport,
      environment,
      interests: selectedInterests,
      extras: selectedExtras,
    })

    const payload = {
      mode: 'known',
      day,
      start_time: startTime,
      end_time: endTime,
      location: {
        address: location.address || 'Gdańsk',
        lat: location.lat ?? 54.372,
        lng: location.lng ?? 18.612,
      },
      budget_pln: budgetPln,
      transport,
      environment,
      interests: selectedInterests,
      keyword: keyword.trim(),
      tags,
      limit: 5,
    }

    setIsSending(true)
    console.log('Wysyłam JSON z formularza na /api/recommendations:', payload)

    try {
      const responseData = await postJsonToBackend<BackendEventItem[]>(
        '/api/recommendations',
        payload
      )
      console.log('Odebrano odpowiedź z backendu:', responseData)
      onComplete({
        events: responseData,
        startLocation: payload.location,
        transportTag: transport,
        startTime,
        dayTag: day,
        tags,
      })
    } catch (err) {
      const msg = err instanceof Error ? err.message : t.backendErrorFallback
      setFormError(msg)
    } finally {
      setIsSending(false)
    }
  }

  return (
    <div className="mx-auto min-h-screen max-w-4xl px-4 py-8 sm:px-6">
      <div className="gdansk-panel mb-6 rounded-2xl p-6 sm:p-8">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={onBackToStart}
            className="btn-gdansk-secondary px-4 py-2 text-sm"
          >
            <ArrowLeft className="h-4 w-4 text-accent" />
            {t.backToPath}
          </button>

          <span className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--theme-gold)] bg-accent-soft px-3.5 py-1 text-xs font-bold uppercase tracking-wide text-accent sm:text-sm">
            <HanseaticCompassIcon className="h-4 w-4" />
            {t.knownBadge}
          </span>
        </div>

        <h1 className="text-2xl font-extrabold sm:text-4xl">{t.knownHeading}</h1>
        <p className="mt-2 text-base text-muted">{t.knownSubheading}</p>
      </div>
      
        <form ref={formRef} onSubmit={handleSubmit} className="flex flex-col gap-5">
        <section className="gdansk-panel rounded-2xl p-5 sm:p-6">
          <h2 className="mb-4 flex items-center gap-2 text-lg font-extrabold">
            <Calendar className="h-5 w-5 text-accent" />
            {t.secTimeTitle}
          </h2>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <span className="mb-1.5 block text-xs font-semibold text-muted">{t.dayLabel}</span>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { id: 'dzis', label: t.today },
                    { id: 'jutro', label: t.tomorrow },
                  ] as const
                ).map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setDay(d.id)}
                    className={`cursor-pointer rounded-xl border-2 py-2.5 text-sm font-bold transition ${
                      day === d.id
                        ? 'border-[var(--theme-gold)] bg-accent text-white'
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
                {t.startFromLabel}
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
                {t.freeUntilLabel}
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

        <section className="gdansk-panel rounded-2xl p-5 sm:p-6">
          <h2 className="mb-4 flex items-center gap-2 text-lg font-extrabold">
            <Coins className="h-5 w-5 text-accent" />
            {t.secBudgetTitle}
          </h2>

          <div className="grid gap-6 md:grid-cols-2">
            <div>
              <div className="mb-2 flex items-center justify-between">
                <label htmlFor="budget-range" className="text-xs font-semibold text-muted">
                  {t.maxBudgetLabel}
                </label>
                <span className="rounded-lg border border-[var(--theme-gold)] bg-accent-soft px-2.5 py-1 text-sm font-bold text-accent">
                  {budgetPln === 0
                    ? t.freeOnly
                    : t.upToPln.replace('{amount}', String(budgetPln))}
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
                className="w-full cursor-pointer accent-[var(--theme-accent)]"
              />

              <div className="mt-2 flex flex-wrap gap-2">
                {[0, 20, 50, 100, 200].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setBudgetPln(preset)}
                    className={`cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-bold transition ${
                      budgetPln === preset
                        ? 'border-[var(--theme-gold)] bg-accent text-white'
                        : 'border-border bg-bg text-ink hover:border-accent'
                    }`}
                  >
                    {preset} {t.currencyShort}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="mb-2 block text-xs font-semibold text-muted">{t.transportLabel}</span>
              <div className="grid grid-cols-2 gap-2">
                {TRANSPORT_OPTIONS.map((tr) => {
                  const active = transport === tr.id
                  return (
                    <button
                      key={tr.id}
                      type="button"
                      onClick={() => setTransport(tr.id)}
                      className={`cursor-pointer rounded-xl border-2 px-3 py-2.5 text-left text-xs font-bold transition sm:text-sm ${
                        active
                          ? 'border-accent bg-accent-soft text-accent'
                          : 'border-border bg-bg text-ink hover:border-accent'
                      }`}
                    >
                      {lang === 'uk' ? tr.labelUk : lang === 'en' ? tr.labelEn : tr.label}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        </section>

        <section className="gdansk-panel rounded-2xl p-5 sm:p-6">
          <h2 className="mb-4 flex items-center gap-2 text-lg font-extrabold">
            <NeptuneTridentIcon className="h-5 w-5 text-accent" />
            {t.secInterestsTitle}
          </h2>

          <div className="grid gap-2.5 sm:grid-cols-2 md:grid-cols-3">
            {INTEREST_OPTIONS.map((item) => {
              const selected = selectedInterests.includes(item.id)
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => toggleItem(selectedInterests, item.id, setSelectedInterests)}
                  className={`flex cursor-pointer items-center justify-between rounded-xl border-2 px-3.5 py-2.5 text-left text-xs font-bold transition sm:text-sm ${
                    selected
                      ? 'border-accent bg-accent-soft text-accent'
                      : 'border-border bg-bg text-ink hover:border-accent'
                  }`}
                >
                  <span>{lang === 'uk' ? item.labelUk : lang === 'en' ? item.labelEn : item.label}</span>
                  {selected && <Check className="h-4 w-4 shrink-0" />}
                </button>
              )
            })}
          </div>

          <div className="mt-5">
            <span className="mb-2 block text-xs font-semibold text-muted">{t.environmentLabel}</span>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: 'any', label: t.envAny },
                  { id: 'indoor', label: t.envIndoor },
                  { id: 'outdoor', label: t.envOutdoor },
                ] as const
              ).map((env) => (
                <button
                  key={env.id}
                  type="button"
                  onClick={() => setEnvironment(env.id)}
                  className={`cursor-pointer rounded-lg border px-4 py-1.5 text-xs font-bold transition ${
                    environment === env.id
                      ? 'border-[var(--theme-gold)] bg-accent text-white'
                      : 'border-border bg-bg text-ink hover:border-accent'
                  }`}
                >
                  {env.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-5">
            <span className="mb-2 block text-xs font-semibold text-muted">{t.extrasLabel}</span>
            <div className="flex flex-wrap gap-2">
              {EXTRA_NEEDS.map((extra) => {
                const active = selectedExtras.includes(extra.id)
                return (
                  <button
                    key={extra.id}
                    type="button"
                    onClick={() => toggleItem(selectedExtras, extra.id, setSelectedExtras)}
                    className={`cursor-pointer rounded-lg border px-3.5 py-1.5 text-xs font-bold transition ${
                      active
                        ? 'border-[var(--theme-gold)] bg-accent text-white'
                        : 'border-border bg-bg text-ink hover:border-accent'
                    }`}
                  >
                    {lang === 'uk' ? extra.labelUk : lang === 'en' ? extra.labelEn : extra.label}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="mt-5">
            <label htmlFor="custom-keyword" className="mb-1.5 block text-xs font-semibold text-muted">
              {t.keywordLabel}
            </label>
            <input
              id="custom-keyword"
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder={t.keywordPlaceholder}
              className="w-full rounded-xl border border-border bg-bg px-4 py-2.5 text-sm outline-none focus:border-accent"
            />
          </div>
        </section>

        {formError && (
          <div className="gdansk-panel rounded-2xl border-red-600 p-4 text-sm font-semibold text-red-700 dark:text-red-300">
            {formError}
          </div>
        )}

        <button
          type="submit"
          disabled={isSending}
          className="btn-gdansk-primary w-full py-4 text-base sm:text-lg"
        >
          {isSending && <Loader2 className="h-5 w-5 animate-spin" />}
          {isSending ? t.submittingBtn : t.submitBtn}
        </button>
      </form>
    </div>
  )
}