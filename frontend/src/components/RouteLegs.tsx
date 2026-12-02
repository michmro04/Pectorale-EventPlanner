import { Bike, Bus, Car, Footprints, Ship, TrainFront, TramFront } from 'lucide-react'
import type { RouteLeg } from '../types/plan'
import { useLanguage, type Lang } from '../i18n/LanguageContext'

interface RouteLegsProps {
  legs: RouteLeg[]
  startLabel: string
  endLabel: string
}

const RAIL_MODES = [
  'RAIL',
  'REGIONAL_RAIL',
  'REGIONAL_FAST_RAIL',
  'LONG_DISTANCE',
  'HIGHSPEED_RAIL',
  'NIGHT_RAIL',
]

const LABELS: Record<
  Lang,
  {
    walk: string
    bike: string
    car: string
    tram: string
    bus: string
    skm: string
    ferry: string
    rail: string
    other: string
    to: string
    getOff: string
  }
> = {
  pl: {
    walk: 'Pieszo',
    bike: 'Rower',
    car: 'Auto',
    tram: 'Tramwaj',
    bus: 'Autobus',
    skm: 'SKM / PKM',
    ferry: 'Tramwaj wodny',
    rail: 'Pociąg',
    other: 'Przejazd',
    to: 'do',
    getOff: 'wysiadka',
  },
  uk: {
    walk: 'Пішки',
    bike: 'Велосипед',
    car: 'Авто',
    tram: 'Трамвай',
    bus: 'Автобус',
    skm: 'SKM / PKM',
    ferry: 'Водний трамвай',
    rail: 'Поїзд',
    other: 'Поїздка',
    to: 'до',
    getOff: 'вихід',
  },
  en: {
    walk: 'Walk',
    bike: 'Bike',
    car: 'Car',
    tram: 'Tram',
    bus: 'Bus',
    skm: 'SKM / PKM',
    ferry: 'Water tram',
    rail: 'Train',
    other: 'Transit',
    to: 'to',
    getOff: 'get off',
  },
}

function legLabel(mode: string, lang: Lang): string {
  const labels = LABELS[lang]
  if (mode === 'WALK') return labels.walk
  if (mode === 'BIKE' || mode === 'RENTAL') return labels.bike
  if (mode === 'CAR' || mode === 'CAR_PARKING' || mode === 'CAR_DROPOFF') return labels.car
  if (mode === 'TRAM') return labels.tram
  if (mode === 'BUS' || mode === 'COACH') return labels.bus
  if (mode === 'SUBURBAN') return labels.skm
  if (mode === 'FERRY') return labels.ferry
  if (RAIL_MODES.includes(mode)) return labels.rail
  return labels.other
}

function LegIcon({ mode }: { mode: string }) {
  const className = 'h-4 w-4 shrink-0 sm:h-5 sm:w-5'
  if (mode === 'WALK') return <Footprints className={className} />
  if (mode === 'BIKE' || mode === 'RENTAL') return <Bike className={className} />
  if (mode === 'CAR' || mode === 'CAR_PARKING' || mode === 'CAR_DROPOFF') return <Car className={className} />
  if (mode === 'TRAM') return <TramFront className={className} />
  if (mode === 'FERRY') return <Ship className={className} />
  if (mode === 'SUBURBAN' || RAIL_MODES.includes(mode)) return <TrainFront className={className} />
  return <Bus className={className} />
}

// MOTIS nazywa punkt startu i celu ogólnie ("START", "END") -> podmieniamy na adresy z aplikacji
function placeName(name: string, fallback: string): string {
  const upper = name.trim().toUpperCase()
  if (upper === '' || upper === 'START' || upper === 'END') return fallback
  return name
}

function formatDistance(distanceM: number | null, lang: Lang): string {
  if (distanceM === null) return ''
  if (distanceM < 1000) return ` (${Math.round(distanceM)} m)`
  const locale = lang === 'uk' ? 'uk-UA' : lang === 'en' ? 'en-US' : 'pl-PL'
  return ` (${(distanceM / 1000).toLocaleString(locale, { maximumFractionDigits: 1 })} km)`
}

export function RouteLegs({ legs, startLabel, endLabel }: RouteLegsProps) {
  const { lang } = useLanguage()
  const labels = LABELS[lang]

  return (
    <ol className="gdansk-panel mt-3 w-full max-w-2xl space-y-2.5 rounded-2xl p-4 text-left text-sm sm:p-5 sm:text-base">
      {legs.map((leg, idx) => {
        const from = placeName(leg.fromName, startLabel)
        const to = placeName(leg.toName, endLabel)
        const isVehicle = leg.line !== null

        return (
          <li key={`${leg.mode}-${idx}`} className="flex items-start gap-3">
            <span className="w-12 shrink-0 pt-0.5 text-xs font-extrabold text-muted sm:text-sm">
              {leg.startTime}
            </span>
            <span className="mt-0.5 text-accent">
              <LegIcon mode={leg.mode} />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5 font-bold">
                <span>{legLabel(leg.mode, lang)}</span>
                {isVehicle && (
                  <span
                    className="rounded-md border border-[var(--theme-gold)] bg-accent px-2 py-0.5 text-xs font-extrabold text-white"
                    style={leg.routeColor ? { backgroundColor: `#${leg.routeColor}` } : undefined}
                  >
                    {leg.line}
                  </span>
                )}
                {leg.headsign && (
                  <span className="text-xs font-semibold text-muted sm:text-sm">
                    → {leg.headsign}
                  </span>
                )}
                <span className="text-xs font-semibold text-muted sm:text-sm">
                  - {leg.durationMin} min{isVehicle ? '' : formatDistance(leg.distanceM, lang)}
                </span>
              </div>
              <p className="mt-0.5 break-words text-xs text-muted sm:text-sm">
                {isVehicle
                  ? `${from} → ${to} (${labels.getOff} ${leg.endTime})`
                  : `${labels.to}: ${to}`}
              </p>
            </div>
          </li>
        )
      })}
    </ol>
  )
}