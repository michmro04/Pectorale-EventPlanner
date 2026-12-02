import { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { Map as MapIcon } from 'lucide-react'
import { useLanguage } from '../i18n/LanguageContext'
import type { BackendEventItem, RouteInfo, RouteLeg } from '../types/plan'
import type { UserLocation } from './AddressPicker'

interface RouteMapProps {
  start: UserLocation
  events: BackendEventItem[]
  currentIndex: number
  routeInfo: RouteInfo
  onSelectEvent: (index: number) => void
}

const TEXTS = {
  pl: { show: 'Pokaż mapę', hide: 'Ukryj mapę', start: 'Start', pick: 'kliknij, aby wybrać' },
  uk: { show: 'Показати мапу', hide: 'Сховати мапу', start: 'Старт', pick: 'натисни, щоб обрати' },
  en: { show: 'Show map', hide: 'Hide map', start: 'Start', pick: 'click to choose' },
}

const GDANSK_CENTER: L.LatLngTuple = [54.372, 18.612]

// Kolor akcentu z motywu aplikacji (zmienia się razem z kolorami UI i trybem ciemnym)
function accentColor(): string {
  const value = getComputedStyle(document.documentElement).getPropertyValue('--theme-accent').trim()
  return value || '#8b2635'
}

// Okrągła pinezka z numerem w środku
function dotIcon(size: number, background: string, text: string): L.DivIcon {
  return L.divIcon({
    className: '',
    html:
      `<div style="width:${size}px;height:${size}px;border-radius:9999px;background:${background};` +
      `border:3px solid #ffffff;box-shadow:0 2px 8px rgba(0,0,0,0.35);display:flex;align-items:center;` +
      `justify-content:center;color:#ffffff;font:700 12px system-ui,sans-serif;">${text}</div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  })
}

// Dymek z nazwą jako zwykły tekst (nazwy wydarzeń pochodzą ze scrapera – nie wstawiamy ich jako HTML)
function tooltipContent(text: string): HTMLElement {
  const span = document.createElement('span')
  span.textContent = text
  return span
}

// Styl linii odcinka: pieszo – szara przerywana, pojazd – kolor linii albo akcent
function legStyle(leg: RouteLeg, accent: string): L.PolylineOptions {
  if (leg.mode === 'WALK') {
    return { color: '#475569', weight: 4, dashArray: '6 8' }
  }
  const color = leg.routeColor ? `#${leg.routeColor}` : accent
  return { color, weight: 6 }
}

export function RouteMap({ start, events, currentIndex, routeInfo, onSelectEvent }: RouteMapProps) {
  const { lang } = useLanguage()
  const texts = TEXTS[lang as keyof typeof TEXTS] || TEXTS.pl

  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<L.Map | null>(null)
  const layerRef = useRef<L.LayerGroup | null>(null)
  // Zawsze najnowsza funkcja wyboru – bez przerysowywania mapy przy każdym renderze
  const onSelectRef = useRef(onSelectEvent)
  onSelectRef.current = onSelectEvent

  const [isOpen, setIsOpen] = useState(false)
  const [sizeVersion, setSizeVersion] = useState(0)

  // 1. Utworzenie mapy (raz)
  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const map = L.map(container, { scrollWheelZoom: false }).setView(GDANSK_CENTER, 12)
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap',
    }).addTo(map)
    const layer = L.layerGroup().addTo(map)

    mapRef.current = map
    layerRef.current = layer

    return () => {
      map.remove()
      mapRef.current = null
      layerRef.current = null
    }
  }, [])

  // 2. Na telefonie mapa jest schowana – po pokazaniu Leaflet musi przeliczyć swój rozmiar
  useEffect(() => {
    if (!isOpen) return
    const timer = window.setTimeout(() => {
      mapRef.current?.invalidateSize()
      setSizeVersion((v) => v + 1)
    }, 50)
    return () => window.clearTimeout(timer)
  }, [isOpen])

  // 3. Rysowanie pinezek i trasy
  useEffect(() => {
    const map = mapRef.current
    const layer = layerRef.current
    if (!map || !layer) return

    layer.clearLayers()
    const accent = accentColor()
    const focusPoints: L.LatLngTuple[] = []

    // Punkt startu
    if (start.lat !== null && start.lng !== null) {
      const point: L.LatLngTuple = [start.lat, start.lng]
      L.marker(point, { icon: dotIcon(22, '#111827', '') })
        .bindTooltip(tooltipContent(`${texts.start}: ${start.address || 'Gdańsk'}`))
        .addTo(layer)
      focusPoints.push(point)
    }

    // Wszystkie propozycje: wybrana duża w kolorze akcentu, pozostałe małe i szare
    for (let i = 0; i < events.length; i++) {
      const event = events[i]
      if (!event.Coordinates) continue

      const point: L.LatLngTuple = [event.Coordinates[0], event.Coordinates[1]]
      const isCurrent = i === currentIndex
      const icon = isCurrent ? dotIcon(34, accent, String(i + 1)) : dotIcon(24, '#94a3b8', String(i + 1))
      const marker = L.marker(point, { icon, zIndexOffset: isCurrent ? 1000 : 0 }).addTo(layer)

      if (isCurrent) {
        marker.bindTooltip(tooltipContent(event.Title))
        focusPoints.push(point)
      } else {
        marker.bindTooltip(tooltipContent(`${event.Title} – ${texts.pick}`))
        const index = i
        marker.on('click', () => onSelectRef.current(index))
      }
    }

    // Trasa: odcinek po odcinku, a gdy ich brak – cała linia albo prosta przerywana
    let drewRoute = false
    if (routeInfo.status === 'ready' && routeInfo.legs) {
      for (const leg of routeInfo.legs) {
        if (leg.geometry && leg.geometry.length > 1) {
          L.polyline(leg.geometry, legStyle(leg, accent)).addTo(layer)
          for (const point of leg.geometry) focusPoints.push(point)
          drewRoute = true
        }
      }
    }
    if (!drewRoute && routeInfo.status === 'ready' && routeInfo.geometry && routeInfo.geometry.length > 1) {
      L.polyline(routeInfo.geometry, { color: accent, weight: 6 }).addTo(layer)
      for (const point of routeInfo.geometry) focusPoints.push(point)
      drewRoute = true
    }
    if (!drewRoute && focusPoints.length >= 2) {
      L.polyline([focusPoints[0], focusPoints[1]], { color: accent, weight: 3, dashArray: '4 8' }).addTo(layer)
    }

    // Kadr mapy: start + wybrane wydarzenie + trasa
    if (focusPoints.length >= 2) {
      map.fitBounds(L.latLngBounds(focusPoints), { padding: [40, 40] })
    } else if (focusPoints.length === 1) {
      map.setView(focusPoints[0], 14)
    }
  }, [start, events, currentIndex, routeInfo, sizeVersion, texts])

  return (
    <div className="lg:sticky lg:top-20">
      {/* Przycisk tylko na telefonie/tablecie (opakowany w div, bo klasa przycisku ustawia display) */}
      <div className="mb-3 lg:hidden">
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-expanded={isOpen}
          className="btn-gdansk-secondary w-full px-4 py-2.5 text-sm"
        >
          <MapIcon className="h-4 w-4 text-accent" />
          {isOpen ? texts.hide : texts.show}
        </button>
      </div>

      <div
        className={`${isOpen ? 'block' : 'hidden'} gdansk-panel relative isolate z-0 overflow-hidden rounded-2xl lg:block`}
      >
        <div ref={containerRef} className="h-80 w-full lg:h-[600px]" />
      </div>
    </div>
  )
}
