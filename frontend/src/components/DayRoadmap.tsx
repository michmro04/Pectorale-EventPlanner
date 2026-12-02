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
  ExternalLink,
  FileText,
  Footprints,
  Loader2,
  MapPin,
  Navigation,
  Tag,
  Ticket,
} from 'lucide-react'
import { fetchRouteForEvent } from '../utils/apiClient'
import { buildArrivalTime, buildDepartureTime, parseEventHour } from '../utils/eventTime'
import { RouteLegs } from './RouteLegs'
import { useVoiceControls } from '../utils/voiceBridge'
import { EditAnswersPanel } from './EditAnswersPanel'
import type { PlanSessionData, RouteInfo } from '../types/plan'
import { useLanguage } from '../i18n/LanguageContext'
import { useSenior } from '../i18n/SeniorContext'
import { GdanskCraneIcon, NeptuneTridentIcon } from './GdanskMotifs'
import { RouteMap } from './RouteMap'

interface DayRoadmapProps {
  session: PlanSessionData
  onSessionChange: (next: PlanSessionData) => void
  onReset: () => void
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
  wiek_ponizej_26: 'under 26',
  wiek_26_60: '26–59',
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
  tanie: 'up to 50 PLN',
  drogie: 'over 50 PLN',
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
  const { isSenior } = useSenior()
  const { events, startLocation } = session
  const roadmapRef = useRef<HTMLDivElement>(null)

  const [currentIndex, setCurrentIndex] = useState(0)
  const [showFullDesc, setShowFullDesc] = useState(false)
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
    // Brak godziny wydarzenia -> trasa od godziny wyjścia ustawionej przez użytkownika
    const departAt = buildDepartureTime(session.startTime, session.dayTag)

    fetchRouteForEvent(
      startLocation,
      currentEvent.Coordinates,
      transportTag,
      controller.signal,
      arriveAt,
      departAt
    ).then((info) => {
      if (!controller.signal.aborted) {
        setRouteInfo(info)
      }
    })

    return () => controller.abort()
  }, [currentIndex, currentEvent, startLocation, transportTag, session.dayTag, session.startTime])

  const handleSwapEvent = () => {
    if (events.length <= 1) return
    setShowFullDesc(false)
    setCurrentIndex((prev) => (prev + 1) % events.length)
  }

  // Sterowanie głosowe: "Inna propozycja" i opis tego, co jest na ekranie
  const describeEvent = (index: number) => {
    const e = events[index]
    if (!e) return 'No events on screen.'
    return `Now showing proposal ${index + 1} of ${events.length}: "${e.Title}", ${e.Hour || 'time unknown'}, ${e.Address || 'address unknown'}, price: ${e.Offers || 'unknown'}.`
  }
  useVoiceControls('results', {
    next_event: () => {
      if (events.length <= 1) return 'There is only one proposal, nothing to switch to.'
      const next = (currentIndex + 1) % events.length
      setShowFullDesc(false)
      setCurrentIndex(next)
      return describeEvent(next)
    },
    show_event: (value) => {
      const n = Number(value)
      if (!Number.isInteger(n) || n < 1 || n > events.length) return `Give a number from 1 to ${events.length}.`
      setShowFullDesc(false)
      setCurrentIndex(n - 1)
      return describeEvent(n - 1)
    },
    get_state: () => describeEvent(currentIndex),
    // Eksport tak samo jak przyciski "JPG" / "PDF" – plik trafia do pobranych
    export_jpg: async () => {
      if (isExporting) return 'An export is already in progress.'
      await handleExportJpg()
      return 'The plan was saved as a JPG image (propozycja-gdansk.jpg) in the browser downloads.'
    },
    export_pdf: async () => {
      if (isExporting) return 'An export is already in progress.'
      await handleExportPdf()
      return 'The plan was saved as a PDF (propozycja-gdansk.pdf) in the browser downloads.'
    },
  })

  const getExportBgColor = () => {
    const cssBg = getComputedStyle(document.documentElement)
      .getPropertyValue('--theme-bg')
      .trim()
    return cssBg || '#f3ebe0'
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
        <div className="gdansk-panel rounded-2xl p-8">
          <p className="text-lg font-extrabold">{t.noEventsFound}</p>
          <button
            type="button"
            onClick={onReset}
            className="btn-gdansk-primary mt-5 px-5 py-2.5 text-sm"
          >
            <ArrowLeft className="h-4 w-4" />
            {t.backAndChange}
          </button>
        </div>
      </div>
    )
  }

  const transportLabel =
    t[transportTag as keyof typeof t] || t.transport_komunikacja
  const isIndoor = currentEvent.Tags?.includes('indoor')
  const isOutdoor = currentEvent.Tags?.includes('outdoor')
  const hasLongDescription = (currentEvent.Description || '').length > 280
  // Link pokazujemy tylko, gdy to zwykły adres http(s) (bez javascript: itp.)
  const eventUrl =
    currentEvent.url && /^https?:\/\//i.test(currentEvent.url) ? currentEvent.url : null

  const formatTag = (tag: string) => {
    if (lang === 'uk') return TAG_LABELS_UK[tag] || tag
    if (lang === 'en') return TAG_LABELS_EN[tag] || tag
    return tag
  }

  return (
    <div className="mx-auto min-h-screen max-w-6xl px-4 py-8 sm:px-6">
      {/* Półprzezroczyste tło pod wszystkimi komponentami (na zdjęciu w tle) */}
      <div className="roadmap-backdrop rounded-3xl p-3 sm:p-5">
      {/* Plan po lewej, mapa po prawej (na telefonie mapa pod planem) */}
      <div className={`grid items-start gap-6 ${isSenior ? '' : 'lg:grid-cols-[minmax(0,1fr)_400px]'}`}>
      {/* Obszar planu */}
      <div ref={roadmapRef} className="rounded-3xl p-1 sm:p-2">
        <div className="gdansk-panel mb-7 flex flex-wrap items-center justify-between gap-4 rounded-2xl p-6 sm:p-7">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--theme-gold)] bg-accent-soft px-3.5 py-1 text-xs font-bold text-accent sm:text-sm">
              <GdanskCraneIcon className="h-4 w-4" />
              {t.bestMatchBadge
                .replace('{current}', String(currentIndex + 1))
                .replace('{total}', String(events.length))}
            </span>
            <h1 className="mt-2.5 text-2xl font-extrabold sm:text-3xl">{currentEvent.Title}</h1>
          </div>

        </div>

        {/* Pionowa oś czasu z wyraźną linią .roadmap-line */}
        <div className="relative mx-auto flex flex-col items-center">
          <div
            aria-hidden="true"
            className="roadmap-line absolute top-4 bottom-4 left-1/2 -translate-x-1/2"
          />

          <div className="relative z-10 flex w-full flex-col items-center">
            {/* Punkt startowy i status trasy */}
            <div className="my-2 flex flex-col items-center">
              <div className="gdansk-pill flex max-w-full flex-wrap items-center justify-center gap-2.5 rounded-xl px-5 py-2.5 text-center text-sm font-bold sm:text-base">
                <span className="rounded-md bg-accent px-2.5 py-0.5 text-white">
                  {routeInfo.status === 'ready' && routeInfo.departureTime
                    ? routeInfo.departureTime
                    : '--:--'}
                </span>
                <MapPin className="h-4 w-4 shrink-0 text-accent" />
                <span>
                  {t.startFromPrefix} <strong>{startLocation.address || 'Gdańsk'}</strong>
                </span>
              </div>

              {/* Wybór środka transportu (ukryty w trybie seniora) */}
              {!isSenior && (
              <div
                role="group"
                aria-label={t.transportLabel}
                className="gdansk-pill mt-3 inline-flex max-w-full flex-wrap justify-center gap-1 rounded-xl p-1"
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
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition sm:text-sm ${
                        active ? 'bg-accent text-white' : 'text-ink hover:bg-accent-soft'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      <span className="hidden sm:inline">{label}</span>
                    </button>
                  )
                })}
              </div>
              )}

              <div className="gdansk-pill mt-3 inline-flex max-w-full flex-wrap items-center justify-center gap-2 rounded-xl px-4 py-2 text-center text-xs font-bold text-accent sm:text-sm">
                {routeInfo.status === 'loading' ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>
                      {transportLabel}: {t.routeCalculating}
                    </span>
                  </>
                ) : routeInfo.status === 'ready' ? (
                  <>
                    <Navigation className="h-4 w-4" />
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
                        ? ` • ${lang === 'uk' ? 'пересадки' : lang === 'en' ? 'transfers' : 'przesiadki'}: ${routeInfo.transfers}`
                        : ''}
                      {routeInfo.arrivalTime
                        ? ` → ${lang === 'uk' ? 'на місці о' : lang === 'en' ? 'arrive at' : 'na miejscu'} ${routeInfo.arrivalTime}`
                        : ''}
                      {routeInfo.summary ? ` • ${t.routeReady}` : ''}
                    </span>
                  </>
                ) : routeInfo.status === 'no_coords' ? (
                  <>
                    <Navigation className="h-4 w-4" />
                    <span>
                      {transportLabel} • {t.routeNoCoords}
                    </span>
                  </>
                ) : (
                  <>
                    <NeptuneTridentIcon className="h-4 w-4" />
                    <span>
                      {transportLabel} •{' '}
                      {lang === 'uk'
                        ? 'не вдалося прокласти маршрут'
                        : lang === 'en'
                          ? 'could not plan the route'
                          : 'nie udało się wyznaczyć trasy'}
                      {routeInfo.reason ? ` (${routeInfo.reason})` : ''}
                    </span>
                  </>
                )}
              </div>

              {/* Przystanki / odcinki trasy */}
              {!isSenior && routeInfo.status === 'ready' && routeInfo.legs && routeInfo.legs.length > 0 && (
                <RouteLegs
                  legs={routeInfo.legs}
                  startLabel={startLocation.address || 'Start'}
                  endLabel={currentEvent.Address || currentEvent.Title}
                />
              )}
            </div>

            {/* Główna karta wydarzenia */}
            <article className="gdansk-panel my-3 w-full rounded-2xl p-6 sm:p-8">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-lg border border-[var(--theme-gold)] bg-accent px-3 py-1 text-xs font-bold uppercase tracking-wide text-white sm:text-sm">
                    {currentEvent.Category || t.defaultEventCategory}
                  </span>
                  <span className="rounded-lg bg-accent-soft px-3 py-1 text-xs font-bold text-accent sm:text-sm">
                    {currentEvent.Hour || t.noData}
                  </span>
                  {(isIndoor || isOutdoor) && (
                    <span className="rounded-lg border border-border bg-bg px-3 py-1 text-xs font-semibold text-muted sm:text-sm">
                      {isIndoor ? t.indoors : t.outdoors}
                    </span>
                  )}
                  <span className="rounded-lg border border-border bg-bg px-3 py-1 text-xs font-semibold text-muted sm:text-sm">
                    {t.matchScore} <strong>{currentEvent.score}</strong>
                  </span>
                </div>
              </div>

              <div className="mt-5 grid gap-3.5 rounded-xl border border-border bg-bg/90 p-4 text-sm sm:grid-cols-3 sm:text-base">
                <div className="flex items-start gap-2.5">
                  <Clock className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
                  <div>
                    <span className="block text-xs text-muted">{t.hourLabel}</span>
                    <strong>{currentEvent.Hour || t.noData}</strong>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
                  <div>
                    <span className="block text-xs text-muted">{t.addressFieldLabel}</span>
                    <strong>{currentEvent.Address || t.noData}</strong>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <Ticket className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
                  <div>
                    <span className="block text-xs text-muted">{t.ticketsLabel}</span>
                    <strong>{currentEvent.Offers || t.noData}</strong>
                  </div>
                </div>
              </div>

              {currentEvent.Description && (
                <div className="mt-5">
                  <p
                    className={`text-sm leading-relaxed text-muted sm:text-base ${
                      !showFullDesc && hasLongDescription ? 'line-clamp-4' : ''
                    }`}
                  >
                    {currentEvent.Description}
                  </p>
                  {hasLongDescription && (
                    <button
                      type="button"
                      onClick={() => setShowFullDesc((prev) => !prev)}
                      className="mt-2.5 inline-flex cursor-pointer items-center gap-1 text-xs font-extrabold text-accent hover:underline sm:text-sm"
                    >
                      {showFullDesc ? (
                        <>
                          {t.collapseDesc} <ChevronUp className="h-4 w-4" />
                        </>
                      ) : (
                        <>
                          {t.expandDesc} <ChevronDown className="h-4 w-4" />
                        </>
                      )}
                    </button>
                  )}
                </div>
              )}

              {/* Link do strony wydarzenia (szczegóły, bilety) */}
              {eventUrl && (
                <a
                  href={eventUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-gdansk-primary mt-5 px-5 py-2.5 text-sm sm:text-base"
                >
                  <ExternalLink className="h-4 w-4" />
                  {t.eventLink}
                </a>
              )}

              {currentEvent.Tags?.length > 0 && (
                <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-border pt-4">
                  <Tag className="mr-1 h-4 w-4 text-accent" />
                  {currentEvent.Tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-lg border border-border bg-bg px-3 py-1 text-xs font-semibold text-muted sm:text-sm"
                    >
                      {formatTag(tag)}
                    </span>
                  ))}
                </div>
              )}
            </article>

            {/* Punkt końcowy */}
            <div className="gdansk-pill mt-3 rounded-xl px-5 py-2.5 text-sm font-bold text-ink sm:text-base">
              {t.destinationPrefix} {currentEvent.Address || currentEvent.Title}
            </div>
          </div>
        </div>
      </div>

        {!isSenior && (
          <RouteMap
            start={startLocation}
            events={events}
            currentIndex={currentIndex}
            routeInfo={routeInfo}
            onSelectEvent={(index) => {
              setShowFullDesc(false)
              setCurrentIndex(index)
            }}
          />
        )}
      </div>

      {/* Na dole: inna propozycja / zmień wybory / Plan B */}
      <div className="mt-6">
        {!isSenior && (
          <EditAnswersPanel
            session={session}
            onSessionChange={onSessionChange}
            currentNumber={currentIndex + 1}
            total={events.length}
            onShowNext={handleSwapEvent}
            transportTag={transportTag}
          />
        )}

        {/* Tryb seniora: zamiast panelu edycji jeden wielki przycisk */}
        {isSenior && events.length > 1 && (
          <button
            type="button"
            onClick={handleSwapEvent}
            className="btn-gdansk-primary mb-6 w-full px-6 py-4 text-lg"
          >
            {t.seniorNext}
          </button>
        )}
      </div>

      {/* Na samym dole: nowe wyszukiwanie + zapis JPG / PDF */}
      <div className="gdansk-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl p-5">
        <button
          type="button"
          onClick={onReset}
          className="btn-gdansk-secondary px-4 py-2 text-sm"
        >
          <ArrowLeft className="h-4 w-4 text-accent" />
          {t.newSearch}
        </button>

        {!isSenior && (
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={isExporting}
              onClick={handleExportJpg}
              className="btn-gdansk-secondary px-4 py-2 text-sm"
            >
              <Download className="h-4 w-4 text-accent" />
              {t.saveJpg}
            </button>
            <button
              type="button"
              disabled={isExporting}
              onClick={handleExportPdf}
              className="btn-gdansk-primary px-4 py-2 text-sm"
            >
              <FileText className="h-4 w-4" />
              {t.downloadPdf}
            </button>
          </div>
        )}
      </div>
      </div>
    </div>
  )
}