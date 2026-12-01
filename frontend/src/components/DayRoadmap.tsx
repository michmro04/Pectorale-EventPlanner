import { useRef, useState } from 'react'
import { toJpeg } from 'html-to-image'
import { jsPDF } from 'jspdf'
import {
  Accessibility,
  ArrowLeft,
  Clock,
  Download,
  ExternalLink,
  FileText,
  MapPin,
  Navigation,
  RefreshCw,
  Sparkles,
} from 'lucide-react'
import type { DayPlanResponse, RoadmapEvent } from '../types/plan'

interface DayRoadmapProps {
  plan: DayPlanResponse
  onReset: () => void
  onSwapEvent: (eventId: string) => Promise<void>
  onUpdateStartTime: (newStartTime: string) => Promise<void>
  onQuickModify: (command: string) => Promise<void>
}

function formatBackendDistance(distanceKm: number | null, isFirst: boolean): string {
  if (typeof distanceKm !== 'number') {
    return 'brak danych'
  }
  const formatted = distanceKm.toLocaleString('pl-PL', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })
  return isFirst ? `${formatted} km od startu` : `${formatted} km od poprzedniego punktu`
}

export function DayRoadmap({
  plan,
  onReset,
  onSwapEvent,
  onUpdateStartTime,
  onQuickModify,
}: DayRoadmapProps) {
  const roadmapRef = useRef<HTMLDivElement>(null)
  const [editingTime, setEditingTime] = useState(false)
  const [startTimeInput, setStartTimeInput] = useState(plan.start_time)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [isExporting, setIsExporting] = useState(false)

  const handleExportJpg = async () => {
    if (!roadmapRef.current) return
    setIsExporting(true)
    try {
      const dataUrl = await toJpeg(roadmapRef.current, {
        quality: 0.95,
        backgroundColor: '#f6f7fb',
      })
      const link = document.createElement('a')
      link.download = `plan-gdansk-${plan.date_label}.jpg`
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
        backgroundColor: '#f6f7fb',
      })
      const pdf = new jsPDF('p', 'mm', 'a4')
      const pageWidth = pdf.internal.pageSize.getWidth()
      const imgProps = pdf.getImageProperties(dataUrl)
      const imgHeight = (imgProps.height * pageWidth) / imgProps.width
      pdf.addImage(dataUrl, 'JPEG', 0, 0, pageWidth, imgHeight)
      pdf.save(`plan-gdansk-${plan.date_label}.pdf`)
    } finally {
      setIsExporting(false)
    }
  }

  const handleTimeSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusyId('retime')
    try {
      await onUpdateStartTime(startTimeInput)
      setEditingTime(false)
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="mx-auto min-h-screen max-w-4xl px-4 py-8 sm:px-8">
      {/* Górny pasek akcji */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onReset}
          className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-muted hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" />
          Nowy plan
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={isExporting}
            onClick={handleExportJpg}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-border bg-surface px-4 py-2 text-sm font-semibold hover:border-accent"
          >
            <Download className="h-4 w-4 text-accent" />
            Zapisz JPG
          </button>
          <button
            type="button"
            disabled={isExporting}
            onClick={handleExportPdf}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-white hover:opacity-90"
          >
            <FileText className="h-4 w-4" />
            Pobierz PDF
          </button>
        </div>
      </div>

      {/* Szybkie polecenia modyfikacji */}
      <div className="mb-8 flex flex-wrap items-center gap-2 rounded-2xl border border-border bg-surface p-4">
        <span className="mr-2 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-accent">
          <Sparkles className="h-4 w-4" />
          Dostosuj propozycję:
        </span>
        {[
          { label: 'Coś bliżej', cmd: 'cos_blizej' },
          { label: 'Bez wieczoru', cmd: 'bez_wieczoru' },
          { label: 'Taniej', cmd: 'taniej' },
          { label: 'Plan B (pada deszcz)', cmd: 'plan_b_deszcz' },
        ].map((chip) => (
          <button
            key={chip.cmd}
            type="button"
            disabled={busyId !== null}
            onClick={async () => {
              setBusyId(chip.cmd)
              try {
                await onQuickModify(chip.cmd)
              } finally {
                setBusyId(null)
              }
            }}
            className="cursor-pointer rounded-full border border-border bg-bg px-3.5 py-1.5 text-xs font-semibold hover:border-accent disabled:opacity-50"
          >
            {chip.label}
          </button>
        ))}
      </div>

      {/* Obszar eksportowany do JPG / PDF */}
      <div ref={roadmapRef} className="rounded-3xl bg-bg p-2 sm:p-4">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="rounded-full bg-accent-soft px-3 py-1 text-xs font-bold text-accent">
              Twój plan • {plan.date_label}
            </span>
            <h1 className="mt-2 text-2xl font-bold sm:text-3xl">Propozycja na dziś w Gdańsku</h1>
          </div>

          {!editingTime ? (
            <button
              type="button"
              onClick={() => {
                setStartTimeInput(plan.start_time)
                setEditingTime(true)
              }}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-border bg-surface px-3.5 py-2 text-sm font-medium hover:border-accent"
            >
              <Clock className="h-4 w-4 text-accent" />
              Start: <strong>{plan.start_time}</strong> (zmień godzinę)
            </button>
          ) : (
            <form onSubmit={handleTimeSubmit} className="flex items-center gap-2">
              <input
                type="time"
                value={startTimeInput}
                onChange={(e) => setStartTimeInput(e.target.value)}
                className="rounded-xl border border-accent bg-surface px-3 py-1.5 text-sm font-semibold"
              />
              <button
                type="submit"
                disabled={busyId === 'retime'}
                className="cursor-pointer rounded-xl bg-accent px-3 py-1.5 text-sm font-semibold text-white"
              >
                Przelicz
              </button>
            </form>
          )}
        </div>

        {/* PIONOWA OŚ CZASU */}
        <div className="relative mx-auto flex max-w-3xl flex-col items-center">
          <div
            aria-hidden="true"
            className="absolute top-4 bottom-4 left-1/2 w-1 -translate-x-1/2 rounded-full bg-accent/30"
          />

          {plan.events.map((event: RoadmapEvent, idx: number) => {
            const distanceText = formatBackendDistance(event.distance_km, idx === 0)

            return (
              <div key={event.id} className="relative z-10 flex w-full flex-col items-center">
                {/* PUNKT WYJŚCIA + DOJSĆIE / DOJAZD Z BACKENDU */}
                <div className="my-3 flex flex-col items-center">
                  <div className="flex max-w-full flex-wrap items-center justify-center gap-2 rounded-2xl border-2 border-accent bg-surface px-4 py-1.5 text-center text-xs font-bold shadow-sm sm:rounded-full sm:text-sm">
                    <span className="rounded-md bg-accent px-2 py-0.5 text-white">
                      {event.transit_before.departure_time}
                    </span>
                    <MapPin className="h-4 w-4 shrink-0 text-accent" />
                    <span>
                      {idx === 0 ? 'Start z: ' : 'Ruszamy z: '}
                      <strong>{event.transit_before.from_location}</strong>
                    </span>
                  </div>

                  <div className="mt-2 inline-flex max-w-full flex-wrap items-center justify-center gap-1.5 rounded-2xl bg-accent-soft px-3 py-1 text-center text-xs font-semibold text-accent sm:rounded-full">
                    <Navigation className="h-3.5 w-3.5" />
                    {distanceText} • {event.transit_before.mode_label} → dotarcie o{' '}
                    {event.transit_before.arrival_time}
                  </div>
                </div>

                {/* PROSTOKĄT WYDARZENIA */}
                <article className="my-2 w-full rounded-2xl border-2 border-border bg-surface p-5 shadow-md transition hover:border-accent sm:p-6">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-lg bg-accent px-2.5 py-1 text-sm font-bold text-white">
                          {event.start_time} – {event.end_time}
                        </span>
                        <span className="rounded-lg bg-accent-soft px-2.5 py-1 text-xs font-semibold text-accent">
                          {event.category}
                        </span>
                        <span className="rounded-lg border border-border px-2.5 py-1 text-xs font-medium text-muted">
                          {event.is_indoor ? 'Pod dachem' : 'Na zewnątrz'}
                        </span>
                      </div>

                      <h2 className="mt-3 text-xl font-bold sm:text-2xl">{event.title}</h2>
                      <p className="mt-1 text-sm text-muted">
                        <strong>{event.location_name}</strong> • {event.address}
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={busyId === event.id}
                      onClick={async () => {
                        setBusyId(event.id)
                        try {
                          await onSwapEvent(event.id)
                        } finally {
                          setBusyId(null)
                        }
                      }}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-border bg-bg px-3 py-2 text-xs font-semibold hover:border-accent disabled:opacity-50"
                    >
                      <RefreshCw
                        className={`h-3.5 w-3.5 ${busyId === event.id ? 'animate-spin' : ''}`}
                      />
                      Inna propozycja
                    </button>
                  </div>

                  <div className="mt-4 grid gap-2 border-t border-border pt-4 text-xs sm:grid-cols-3 sm:text-sm">
                    <div>
                      <span className="text-muted">Koszt: </span>
                      <strong>{event.price}</strong>
                    </div>
                    <div>
                      <span className="text-muted">Odległość: </span>
                      <strong>{distanceText}</strong>
                    </div>
                    <div className="flex items-center gap-1">
                      <Accessibility className="h-4 w-4 shrink-0 text-accent" />
                      <span>{event.accessibility}</span>
                    </div>
                  </div>

                  <div className="mt-3">
                    <a
                      href={event.source_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-accent underline hover:opacity-80"
                    >
                      Zobacz źródło wydarzenia
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </article>
              </div>
            )
          })}

          {plan.events.length > 0 && (
            <div className="relative z-10 mt-3 max-w-full rounded-2xl border-2 border-border bg-surface px-4 py-1.5 text-center text-xs font-semibold text-muted sm:rounded-full">
              Koniec o {plan.events[plan.events.length - 1].end_time} •{' '}
              {plan.events[plan.events.length - 1].location_name}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}