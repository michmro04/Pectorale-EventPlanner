import { useEffect, useRef, useState } from 'react'
import { toJpeg } from 'html-to-image'
import { jsPDF } from 'jspdf'
import {
  ArrowLeft,
  Bike,
  Bus,
  Car,
  ChevronDown,
  ChevronUp,
  Clock,
  Download,
  FileText,
  Footprints,
  Loader2,
  MapPin,
  Navigation,
  Tag,
  Ticket,
} from 'lucide-react'
import { fetchRouteForEvent } from '../utils/apiClient'
import { buildArrivalTime, parseEventHour } from '../utils/eventTime'
import { RouteLegs } from './RouteLegs'
import type { PlanSessionData, RouteInfo } from '../types/plan'
import { useLanguage } from '../i18n/LanguageContext'
import { EditAnswersPanel } from './EditAnswersPanel'

interface DayRoadmapProps {
  session: PlanSessionData
  onReset: () => void
  onSessionChange: (next: PlanSessionData) => void
}

const TAG_LABELS_UK: Record<string, string> = {
  wiek_ponizej_26: 'до 26 років',
  wiek_26_60: '26–59 років',
  wiek_60_plus: '60+',
  kobieta: 'для жінок',
  mezczyzna: 'для чоловіків',
  czas_krotki: 'до 4 год',
  czas_dlugi: 'понад 4 год',
  rano: 'ранок',
  popoludnie: 'день',
  wieczor: 'вечір',
  dzis: 'сьогодні',
  jutro: 'завтра',
  outdoor: 'на вулиці',
  indoor: 'у приміщенні',
  blisko: 'поруч',
  cale_miasto: 'усе місто',
  dostepnosc: 'без бар’єрів',
  pelna_mobilnosc: 'повна мобільність',
  spokojnie: 'спокійно',
  aktywnie: 'активно',
  widz: 'глядач',
  uczestnik: 'учасник',
  darmowe: 'безкоштовно',
  platne: 'платно',
  tanie: 'до 50 зл',
  drogie: 'понад 50 зл',
  solo: 'соло',
  grupa: 'компанією',
  z_dziecmi: 'з дітьми',
  bez_dzieci: 'без дітей',
  dzieci_male: 'діти до 6 років',
  dzieci_starsze: 'діти 6+',
  wozek: 'доступно з візком',
  jezyk_pl: 'польською',
  jezyk_obcy: 'EN / UA',
}

const TAG_LABELS_EN: Record<string, string> = {
  wiek_ponizej_60: 'under 60',
  wiek_40_plus: '40+',
  wiek_60_plus: '60+',
  kobieta: 'for women',
  mezczyzna: 'for men',
  czas_krotki: 'under 4 hrs',
  czas_dlugi: 'over 4 hrs',
  rano: 'morning',
  popoludnie: 'afternoon',
  wieczor: 'evening',
  dzis: 'today',
  jutro: 'tomorrow',
  outdoor: 'outdoors',
  indoor: 'indoors',
  blisko: 'nearby',
  cale_miasto: 'city-wide',
  dostepnosc: 'step-free',
  pelna_mobilnosc: 'full mobility',
  spokojnie: 'calm',
  aktywnie: 'active',
  widz: 'spectator',
  uczestnik: 'interactive',
  darmowe: 'free',
  platne: 'paid',
  tanie: 'up to 30 PLN',
  drogie: '50+ PLN',
  solo: 'solo',
  grupa: 'group',
  z_dziecmi: 'kid-friendly',
  bez_dzieci: 'no kids',
  dzieci_male: 'kids under 6',
  dzieci_starsze: 'kids 6+',
  wozek: 'stroller access',
  jezyk_pl: 'in Polish',
  jezyk_obcy: 'EN / UA',
}

// Przełącznik środka transportu na ekranie wyniku (etykiety z tłumaczeń: t[tag])
const TRANSPORT_OPTIONS = [
  { tag: 'transport_komunikacja', icon: Bus },
  { tag: 'transport_pieszo', icon: Footprints },
  { tag: 'transport_rower', icon: Bike },
  { tag: 'transport_auto', icon: Car },
] as const

export function DayRoadmap({ session, onReset, onSessionChange }: DayRoadmapProps) {
  const { lang, t } = useLanguage()
  const { events, startLocation } = session
  const roadmapRef = useRef<HTMLDivElement>(null)

  const [currentIndex, setCurrentIndex] = useState(0)
  const [showFullDesc, setShowFullDesc] = useState(false)
  const [editingTime, setEditingTime] = useState(false)
  const [startTimeInput, setStartTimeInput] = useState(session.startTime || '12:00')
  const [routeInfo, setRouteInfo] = useState<RouteInfo>({ status: 'loading' })
  // Środek transportu: startowo z ankiety/formularza, użytkownik może go zmienić na ekranie wyniku
  const [transportTag, setTransportTag] = useState<string>(session.transportTag || 'transport_komunikacja')
  const [isExporting, setIsExporting] = useState(false)

  // Po edycji wyborów lub Planie B środek transportu bierzemy z nowej sesji
  useEffect(() => {
    setTransportTag(session.transportTag || 'transport_komunikacja')
  }, [session])

  // Nowe propozycje po edycji wyborów -> zaczynamy od pierwszej
  useEffect(() => {
    setCurrentIndex(0)
    setShowFullDesc(false)
  }, [events])

  const currentEvent = events[currentIndex]

  useEffect(() => {
    if (!currentEvent) return

    const controller = new AbortController()
    setRouteInfo({ status: 'loading' })

    // Znana godzina wydarzenia -> połączenie, które dowiezie 10 min przed startem
    const arriveAt = buildArrivalTime(parseEventHour(currentEvent.Hour), session.dayTag)

    fetchRouteForEvent(
      startLocation,
      currentEvent.Coordinates,
      transportTag,
      controller.signal,
      arriveAt
    ).then((info) => {
      if (!controller.signal.aborted) {
        setRouteInfo(info)
      }
    })

    return () => controller.abort()
  }, [currentIndex, currentEvent, startLocation, transportTag, session.dayTag])

  const handleSwapEvent = () => {
    if (events.length <= 1) return
    setShowFullDesc(false)
    setCurrentIndex((prev) => (prev + 1) % events.length)
  }

  const getExportBgColor = () => {
    const cssBg = getComputedStyle(document.documentElement)
      .getPropertyValue('--theme-bg')
      .trim()
    return cssBg || '#f6f7fb'
  }

  const handleExportJpg = async () => {
    if (!roadmapRef.current) return
    setIsExporting(true)
    try {
      const dataUrl = await toJpeg(roadmapRef.current, {
        quality: 0.95,
        backgroundColor: getExportBgColor(),
      })
      const link = document.createElement('a')
      link.download = 'propozycja-gdansk.jpg'
      link.href = dataUrl
      link.click()
    } finally {
      setIsExporting(false)
    }
  }

  const handleExportPdf = async () => {
    if (!roadmapRef.current) return
    setIsExporting(true)
    try {
      const dataUrl = await toJpeg(roadmapRef.current, {
        quality: 0.95,
        backgroundColor: getExportBgColor(),
      })
      const pdf = new jsPDF('p', 'mm', 'a4')
      const pageWidth = pdf.internal.pageSize.getWidth()
      const imgProps = pdf.getImageProperties(dataUrl)
      const imgHeight = (imgProps.height * pageWidth) / imgProps.width
      pdf.addImage(dataUrl, 'JPEG', 0, 0, pageWidth, imgHeight)
      pdf.save('propozycja-gdansk.pdf')
    } finally {
      setIsExporting(false)
    }
  }

  if (!currentEvent) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 text-center">
        <p className="text-lg font-semibold">{t.noEventsFound}</p>
        <button
          type="button"
          onClick={onReset}
          className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          {t.backAndChange}
        </button>
      </div>
    )
  }

  const transportLabel =
    t[transportTag as keyof typeof t] || t.transport_komunikacja
  const isIndoor = currentEvent.Tags?.includes('indoor')
  const isOutdoor = currentEvent.Tags?.includes('outdoor')
  const hasLongDescription = (currentEvent.Description || '').length > 280

  const formatTag = (tag: string) => {
    if (lang === 'uk') return TAG_LABELS_UK[tag] || tag
    if (lang === 'en') return TAG_LABELS_EN[tag] || tag
    return tag
  }

  return (
    <div className="mx-auto min-h-screen max-w-4xl px-4 py-8 sm:px-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onReset}
          className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-muted hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" />
          {t.newSearch}
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={isExporting}
            onClick={handleExportJpg}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-border bg-surface px-4 py-2 text-sm font-semibold hover:border-accent"
          >
            <Download className="h-4 w-4 text-accent" />
            {t.saveJpg}
          </button>
          <button
            type="button"
            disabled={isExporting}
            onClick={handleExportPdf}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-white hover:opacity-90"
          >
            <FileText className="h-4 w-4" />
            {t.downloadPdf}
          </button>
        </div>
      </div>

      <EditAnswersPanel
        session={session}
        onSessionChange={onSessionChange}
        currentNumber={currentIndex + 1}
        total={events.length}
        onShowNext={handleSwapEvent}
        transportTag={transportTag}
      />

      <div ref={roadmapRef} className="rounded-3xl bg-bg p-2 sm:p-4">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="rounded-full bg-accent-soft px-3 py-1 text-xs font-bold text-accent">
              {t.bestMatchBadge
                .replace('{current}', String(currentIndex + 1))
                .replace('{total}', String(events.length))}
            </span>
            <h1 className="mt-2 text-2xl font-bold sm:text-3xl">{t.roadmapHeading}</h1>
          </div>

          {!editingTime ? (
            <button
              type="button"
              onClick={() => setEditingTime(true)}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-border bg-surface px-3.5 py-2 text-sm font-medium hover:border-accent"
            >
              <Clock className="h-4 w-4 text-accent" />
              {t.departureLabel}: <strong>{startTimeInput}</strong> ({t.changeBtn})
            </button>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                setEditingTime(false)
              }}
              className="flex items-center gap-2"
            >
              <input
                type="time"
                value={startTimeInput}
                onChange={(e) => setStartTimeInput(e.target.value)}
                className="rounded-xl border border-accent bg-surface px-3 py-1.5 text-sm font-semibold"
              />
              <button
                type="submit"
                className="cursor-pointer rounded-xl bg-accent px-3 py-1.5 text-sm font-semibold text-white"
              >
                {t.saveBtn}
              </button>
            </form>
          )}
        </div>

        <div className="relative mx-auto flex max-w-3xl flex-col items-center">
          <div
            aria-hidden="true"
            className="absolute top-4 bottom-4 left-1/2 w-1 -translate-x-1/2 rounded-full bg-accent/30"
          />

          <div className="relative z-10 flex w-full flex-col items-center">
            <div className="my-3 flex flex-col items-center">
              <div className="flex max-w-full flex-wrap items-center justify-center gap-2 rounded-2xl border-2 border-accent bg-surface px-4 py-1.5 text-center text-xs font-bold shadow-sm sm:rounded-full sm:text-sm">
                <span className="rounded-md bg-accent px-2 py-0.5 text-white">
                  {routeInfo.status === 'ready' && routeInfo.departureTime
                    ? routeInfo.departureTime
                    : startTimeInput}
                </span>
                <MapPin className="h-4 w-4 shrink-0 text-accent" />
                <span>
                  {t.startFromPrefix} <strong>{startLocation.address || 'Gdańsk'}</strong>
                </span>
              </div>

              {/* WYBÓR ŚRODKA TRANSPORTU */}
              <div
                role="group"
                aria-label={t.transportLabel}
                className="mt-2.5 inline-flex max-w-full flex-wrap justify-center gap-1 rounded-2xl border border-border bg-surface p-1 shadow-sm"
              >
                {TRANSPORT_OPTIONS.map((option) => {
                  const active = option.tag === transportTag
                  const Icon = option.icon
                  const label = t[option.tag]
                  return (
                    <button
                      key={option.tag}
                      type="button"
                      aria-label={label}
                      aria-pressed={active}
                      onClick={() => setTransportTag(option.tag)}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                        active ? 'bg-accent text-white' : 'text-ink hover:bg-bg'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      <span className="hidden sm:inline">{label}</span>
                    </button>
                  )
                })}
              </div>

              <div className="mt-2.5 inline-flex max-w-full flex-wrap items-center justify-center gap-1.5 rounded-2xl bg-accent-soft px-3.5 py-1 text-center text-xs font-semibold text-accent sm:rounded-full">
                {routeInfo.status === 'loading' ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>
                      {transportLabel}: {t.routeCalculating}
                    </span>
                  </>
                ) : routeInfo.status === 'ready' ? (
                  <>
                    <Navigation className="h-3.5 w-3.5" />
                    <span>
                      {transportLabel}
                      {typeof routeInfo.durationMin === 'number'
                        ? ` • ${t.routeApproxMin.replace('{min}', String(routeInfo.durationMin))}`
                        : ''}
                     {typeof routeInfo.distanceKm === 'number'
                        ? ` (${routeInfo.distanceKm.toLocaleString(
                            lang === 'uk' ? 'uk-UA' : lang === 'en' ? 'en-US' : 'pl-PL'
                        )} km)`
                        : ''}
                      {typeof routeInfo.transfers === 'number' &&
                      transportTag === 'transport_komunikacja'
                        ? ` • ${lang === 'uk' ? 'пересадки' : 'przesiadki'}: ${routeInfo.transfers}`
                        : ''}
                      {routeInfo.arrivalTime
                        ? ` → ${lang === 'uk' ? 'на місці о' : 'na miejscu'} ${routeInfo.arrivalTime}`
                        : ''}
                      {routeInfo.summary ? ` • ${t.routeReady}` : ''}
                    </span>
                  </>
                ) : routeInfo.status === 'no_coords' ? (
                  <>
                    <Navigation className="h-3.5 w-3.5" />
                    <span>
                      {transportLabel} • {t.routeNoCoords}
                    </span>
                  </>
                ) : (
                  <>
                    <Navigation className="h-3.5 w-3.5" />
                    <span>
                      {transportLabel} •{' '}
                      {lang === 'uk' ? 'не вдалося прокласти маршрут' : 'nie udało się wyznaczyć trasy'}
                      {routeInfo.reason ? ` (${routeInfo.reason})` : ''}
                    </span>
                  </>
                )}
              </div>

              {/* PRZYSTANKI / ODCINKI TRASY */}
              {routeInfo.status === 'ready' && routeInfo.legs && routeInfo.legs.length > 0 && (
                <RouteLegs
                  legs={routeInfo.legs}
                  startLabel={startLocation.address || 'Start'}
                  endLabel={currentEvent.Address || currentEvent.Title}
                />
              )}
            </div>

            <article className="my-2 w-full rounded-2xl border-2 border-border bg-surface p-5 shadow-md transition hover:border-accent sm:p-7">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-lg bg-accent px-2.5 py-1 text-xs font-bold uppercase tracking-wide text-white">
                    {currentEvent.Category || t.defaultEventCategory}
                  </span>
                  <span className="rounded-lg bg-accent-soft px-2.5 py-1 text-xs font-bold text-accent">
                    {currentEvent.Hour || t.noData}
                  </span>
                  {(isIndoor || isOutdoor) && (
                    <span className="rounded-lg border border-border px-2.5 py-1 text-xs font-medium text-muted">
                      {isIndoor ? t.indoors : t.outdoors}
                    </span>
                  )}
                  <span className="rounded-lg border border-border px-2.5 py-1 text-xs font-medium text-muted">
                    {t.matchScore} <strong>{currentEvent.score}</strong>
                  </span>
                </div>
              </div>

              <h2 className="mt-4 text-xl font-bold sm:text-2xl">{currentEvent.Title}</h2>

              <div className="mt-4 grid gap-3 rounded-xl border border-border bg-bg p-4 text-sm sm:grid-cols-3">
                <div className="flex items-start gap-2">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                  <div>
                    <span className="block text-xs text-muted">{t.hourLabel}</span>
                    <strong>{currentEvent.Hour || t.noData}</strong>
                  </div>
                </div>

                <div className="flex items-start gap-2">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                  <div>
                    <span className="block text-xs text-muted">{t.addressFieldLabel}</span>
                    <strong>{currentEvent.Address || t.noData}</strong>
                  </div>
                </div>

                <div className="flex items-start gap-2">
                  <Ticket className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                  <div>
                    <span className="block text-xs text-muted">{t.ticketsLabel}</span>
                    <strong>{currentEvent.Offers || t.noData}</strong>
                  </div>
                </div>
              </div>

              {currentEvent.Description && (
                <div className="mt-4">
                  <p
                    className={`text-sm leading-relaxed text-muted ${
                      !showFullDesc && hasLongDescription ? 'line-clamp-4' : ''
                    }`}
                  >
                    {currentEvent.Description}
                  </p>
                  {hasLongDescription && (
                    <button
                      type="button"
                      onClick={() => setShowFullDesc((prev) => !prev)}
                      className="mt-2 inline-flex cursor-pointer items-center gap-1 text-xs font-bold text-accent hover:underline"
                    >
                      {showFullDesc ? (
                        <>
                          {t.collapseDesc} <ChevronUp className="h-3.5 w-3.5" />
                        </>
                      ) : (
                        <>
                          {t.expandDesc} <ChevronDown className="h-3.5 w-3.5" />
                        </>
                      )}
                    </button>
                  )}
                </div>
              )}

              {currentEvent.Tags?.length > 0 && (
                <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-border pt-4">
                  <Tag className="mr-1 h-3.5 w-3.5 text-muted" />
                  {currentEvent.Tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full border border-border bg-bg px-2.5 py-0.5 text-xs font-medium text-muted"
                    >
                      {formatTag(tag)}
                    </span>
                  ))}
                </div>
              )}
            </article>

            <div className="mt-3 rounded-full border-2 border-border bg-surface px-4 py-1.5 text-xs font-semibold text-muted">
              {t.destinationPrefix} {currentEvent.Address || currentEvent.Title}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}