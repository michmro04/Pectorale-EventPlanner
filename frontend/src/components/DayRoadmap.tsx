import { useEffect, useRef, useState } from 'react'
import { toJpeg } from 'html-to-image'
import { jsPDF } from 'jspdf'
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Clock,
  Download,
  FileText,
  Loader2,
  MapPin,
  Navigation,
  RefreshCw,
  Tag,
  Ticket,
} from 'lucide-react'
import { fetchRouteForEvent } from '../utils/apiClient'
import type { PlanSessionData, RouteInfo } from '../types/plan'
import { useLanguage } from '../i18n/LanguageContext'
import { GdanskCraneIcon, NeptuneTridentIcon } from './GdanskMotifs'

interface DayRoadmapProps {
  session: PlanSessionData
  onSessionChange?: (next: PlanSessionData) => void
  onReset: () => void
}

const TAG_LABELS_UK: Record<string, string> = {
  wiek_ponizej_60: 'до 60 років',
  wiek_40_plus: '40+',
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
  tanie: 'до 30 зл',
  drogie: 'від 50 зл',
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

export function DayRoadmap({ session, onReset }: DayRoadmapProps) {
  const { lang, t } = useLanguage()
  const { events, startLocation, transportTag } = session
  const roadmapRef = useRef<HTMLDivElement>(null)

  const [currentIndex, setCurrentIndex] = useState(0)
  const [showFullDesc, setShowFullDesc] = useState(false)
  const [editingTime, setEditingTime] = useState(false)
  const [startTimeInput, setStartTimeInput] = useState(session.startTime || '12:00')
  const [routeInfo, setRouteInfo] = useState<RouteInfo>({ status: 'loading' })
  const [isExporting, setIsExporting] = useState(false)

  const currentEvent = events[currentIndex]

  useEffect(() => {
    if (!currentEvent) return

    const controller = new AbortController()
    setRouteInfo({ status: 'loading' })

    fetchRouteForEvent(
      startLocation,
      currentEvent.Coordinates,
      transportTag,
      controller.signal
    ).then((info) => {
      if (!controller.signal.aborted) {
        setRouteInfo(info)
      }
    })

    return () => controller.abort()
  }, [currentIndex, currentEvent, startLocation, transportTag])

  const handleSwapEvent = () => {
    if (events.length <= 1) return
    setShowFullDesc(false)
    setCurrentIndex((prev) => (prev + 1) % events.length)
  }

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

  const formatTag = (tag: string) => {
    if (lang === 'uk') return TAG_LABELS_UK[tag] || tag
    if (lang === 'en') return TAG_LABELS_EN[tag] || tag
    return tag
  }

  return (
    <div className="mx-auto min-h-screen max-w-4xl px-4 py-8 sm:px-6">
      {/* Górny pasek akcji */}
      <div className="gdansk-panel mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl p-5">
        <button
          type="button"
          onClick={onReset}
          className="btn-gdansk-secondary px-4 py-2 text-sm"
        >
          <ArrowLeft className="h-4 w-4 text-accent" />
          {t.newSearch}
        </button>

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
      </div>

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
            <h1 className="mt-2.5 text-2xl font-extrabold sm:text-3xl">{t.roadmapHeading}</h1>
          </div>

          {!editingTime ? (
            <button
              type="button"
              onClick={() => setEditingTime(true)}
              className="btn-gdansk-secondary px-4 py-2 text-sm"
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
                className="rounded-xl border-2 border-accent bg-bg px-3 py-1.5 text-sm font-bold"
              />
              <button
                type="submit"
                className="btn-gdansk-primary px-4 py-1.5 text-sm"
              >
                {t.saveBtn}
              </button>
            </form>
          )}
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
              <div className="gdansk-pill flex flex-wrap items-center justify-center gap-2.5 rounded-xl px-5 py-2.5 text-sm font-bold sm:text-base">
                <span className="rounded-md bg-accent px-2.5 py-0.5 text-white">
                  {startTimeInput}
                </span>
                <MapPin className="h-4 w-4 shrink-0 text-accent" />
                <span>
                  {t.startFromPrefix} <strong>{startLocation.address || 'Gdańsk'}</strong>
                </span>
              </div>

              <div className="gdansk-pill mt-3 inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold text-accent sm:text-sm">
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
                      {transportLabel} • {t.routePending}
                    </span>
                  </>
                )}
              </div>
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

                <button
                  type="button"
                  disabled={events.length <= 1}
                  onClick={handleSwapEvent}
                  className="btn-gdansk-primary px-4 py-2 text-xs sm:text-sm"
                >
                  <RefreshCw className="h-4 w-4" />
                  {t.swapEvent}
                </button>
              </div>

              <h2 className="mt-4 text-2xl font-extrabold sm:text-3xl">{currentEvent.Title}</h2>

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
    </div>
  )
}