import { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { Crosshair, Loader2, MapPin, Search } from 'lucide-react'
import { GDANSK_DISTRICTS } from '../data/quizQuestions'

export interface UserLocation {
  address: string
  lat: number | null
  lng: number | null
}

interface AddressSuggestion {
  id: string
  label: string
  subtitle: string
  lat: number
  lng: number
}

interface PhotonFeature {
  geometry: {
    coordinates: [number, number] // [lng, lat]
  }
  properties: {
    osm_id?: number
    name?: string
    street?: string
    housenumber?: string
    district?: string
    locality?: string
    city?: string
  }
}

interface AddressPickerProps {
  value: UserLocation
  onChange: (next: UserLocation) => void
  error?: string | null
}

const GDANSK_CENTER: [number, number] = [54.372, 18.612]

const PIN_ICON = L.divIcon({
  className: '',
  html: `<div style="width:22px;height:22px;border-radius:9999px;background:#0f766e;border:3px solid #ffffff;box-shadow:0 2px 8px rgba(0,0,0,0.35);"></div>`,
  iconSize: [22, 22],
  iconAnchor: [11, 11],
})

function formatPhotonLabel(props: PhotonFeature['properties']): { label: string; subtitle: string } {
  const streetPart = [props.street, props.housenumber].filter(Boolean).join(' ')
  let label = ''

  if (props.name && streetPart && props.name !== props.street) {
    label = `${props.name} (${streetPart})`
  } else {
    label = streetPart || props.name || 'Wybrany punkt'
  }

  const area = props.district || props.locality
  const city = props.city || 'Gdańsk'
  const subtitle = [area, city].filter(Boolean).join(', ')

  return { label, subtitle }
}

export function AddressPicker({ value, onChange, error }: AddressPickerProps) {
  const [query, setQuery] = useState(value.address)
  const [suggestions, setSuggestions] = useState<AddressSuggestion[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const [isDropdownOpen, setIsDropdownOpen] = useState(false)
  const [geoStatus, setGeoStatus] = useState<string | null>(null)

  const wrapperRef = useRef<HTMLDivElement>(null)
  const mapContainerRef = useRef<HTMLDivElement>(null)
  const mapInstanceRef = useRef<L.Map | null>(null)
  const markerRef = useRef<L.Marker | null>(null)
  const skipNextFetchRef = useRef(false)

  // Synchronizacja pola tekstowego, gdy adres zmieni się z zewnątrz
  useEffect(() => {
    setQuery(value.address)
  }, [value.address])

  // Zamykanie listy podpowiedzi po kliknięciu poza komponent
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setIsDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // Autouzupełnianie z Photon API (OpenStreetMap) z zawężeniem do okolic Gdańska
  useEffect(() => {
    if (skipNextFetchRef.current) {
      skipNextFetchRef.current = false
      return
    }

    const trimmed = query.trim()
    if (trimmed.length < 3) {
      setSuggestions([])
      setIsDropdownOpen(false)
      return
    }

    const controller = new AbortController()
    const timer = window.setTimeout(async () => {
      setIsSearching(true)
      try {
        const url =
          `https://photon.komoot.io/api/?q=${encodeURIComponent(trimmed)}` +
          `&lat=54.372&lon=18.612&bbox=18.42,54.27,18.95,54.45&limit=6`

        const res = await fetch(url, { signal: controller.signal })
        if (!res.ok) throw new Error('Photon error')

        const data = (await res.json()) as { features?: PhotonFeature[] }
        const parsed: AddressSuggestion[] = (data.features ?? []).map((f, idx) => {
          const [lng, lat] = f.geometry.coordinates
          const { label, subtitle } = formatPhotonLabel(f.properties)
          return {
            id: `${f.properties.osm_id ?? idx}-${lat}-${lng}`,
            label,
            subtitle,
            lat: Number(lat.toFixed(5)),
            lng: Number(lng.toFixed(5)),
          }
        })

        setSuggestions(parsed)
        setIsDropdownOpen(parsed.length > 0)
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          setSuggestions([])
        }
      } finally {
        setIsSearching(false)
      }
    }, 300)

    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [query])

  // Inicjalizacja interaktywnej mapy Leaflet
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return

    const initialCenter: [number, number] =
      value.lat !== null && value.lng !== null ? [value.lat, value.lng] : GDANSK_CENTER

    const map = L.map(mapContainerRef.current).setView(
      initialCenter,
      value.lat !== null ? 15 : 12
    )

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap',
      maxZoom: 19,
    }).addTo(map)

    if (value.lat !== null && value.lng !== null) {
      markerRef.current = L.marker([value.lat, value.lng], { icon: PIN_ICON }).addTo(map)
    }

    // Kliknięcie na mapie ustawia pinezkę i pobiera nazwę adresu
    map.on('click', async (e: L.LeafletMouseEvent) => {
      const lat = Number(e.latlng.lat.toFixed(5))
      const lng = Number(e.latlng.lng.toFixed(5))

      if (markerRef.current) {
        markerRef.current.setLatLng([lat, lng])
      } else {
        markerRef.current = L.marker([lat, lng], { icon: PIN_ICON }).addTo(map)
      }

      setGeoStatus('Sprawdzam adres klikniętego punktu...')
      setIsDropdownOpen(false)

      try {
        const res = await fetch(`https://photon.komoot.io/reverse?lon=${lng}&lat=${lat}`)
        const data = (await res.json()) as { features?: PhotonFeature[] }
        const first = data.features?.[0]
        const resolvedAddress = first
          ? formatPhotonLabel(first.properties).label
          : `Punkt na mapie (${lat}, ${lng})`

        skipNextFetchRef.current = true
        setQuery(resolvedAddress)
        onChange({ address: resolvedAddress, lat, lng })
        setGeoStatus(`Wybrano punkt na mapie (${lat}, ${lng})`)
      } catch {
        const fallback = `Punkt na mapie (${lat}, ${lng})`
        skipNextFetchRef.current = true
        setQuery(fallback)
        onChange({ address: fallback, lat, lng })
        setGeoStatus(null)
      }
    })

    mapInstanceRef.current = map

    return () => {
      map.remove()
      mapInstanceRef.current = null
      markerRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Aktualizacja pinezki i widoku mapy po wyborze z listy, dzielnicy lub GPS
  useEffect(() => {
    const map = mapInstanceRef.current
    if (!map || value.lat === null || value.lng === null) return

    if (markerRef.current) {
      markerRef.current.setLatLng([value.lat, value.lng])
    } else {
      markerRef.current = L.marker([value.lat, value.lng], { icon: PIN_ICON }).addTo(map)
    }

    map.flyTo([value.lat, value.lng], 15, { duration: 0.6 })
  }, [value.lat, value.lng])

  const handleSelectSuggestion = (item: AddressSuggestion) => {
    const fullAddress = item.subtitle ? `${item.label}, ${item.subtitle}` : item.label
    skipNextFetchRef.current = true
    setQuery(fullAddress)
    setSuggestions([])
    setIsDropdownOpen(false)
    setGeoStatus(`Współrzędne: ${item.lat}, ${item.lng}`)
    onChange({ address: fullAddress, lat: item.lat, lng: item.lng })
  }

  const handleGetGps = () => {
    if (!navigator.geolocation) {
      setGeoStatus('Przeglądarka nie obsługuje GPS — wpisz adres lub kliknij na mapie.')
      return
    }

    setGeoStatus('Pobieram lokalizację GPS...')

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(5))
        const lng = Number(pos.coords.longitude.toFixed(5))

        try {
          const res = await fetch(`https://photon.komoot.io/reverse?lon=${lng}&lat=${lat}`)
          const data = (await res.json()) as { features?: PhotonFeature[] }
          const first = data.features?.[0]
          const resolved = first
            ? formatPhotonLabel(first.properties).label
            : `Moja lokalizacja (${lat}, ${lng})`

          skipNextFetchRef.current = true
          setQuery(resolved)
          onChange({ address: resolved, lat, lng })
          setGeoStatus(`GPS: ${lat}, ${lng}`)
        } catch {
          const fallback = `Moja lokalizacja (${lat}, ${lng})`
          skipNextFetchRef.current = true
          setQuery(fallback)
          onChange({ address: fallback, lat, lng })
          setGeoStatus(`GPS: ${lat}, ${lng}`)
        }
      },
      () => {
        setGeoStatus('Brak dostępu do GPS — wpisz adres lub kliknij punkt na mapie.')
      },
      { enableHighAccuracy: false, timeout: 8000 }
    )
  }

  return (
    <div ref={wrapperRef} className="mb-6 w-full rounded-2xl border-2 border-border bg-surface p-5">
      <label className="mb-2 flex items-center gap-2 text-sm font-semibold">
        <MapPin className="h-4 w-4 text-accent" />
        Skąd ruszasz? (wpisz adres/przystanek, kliknij na mapie lub użyj GPS)
      </label>

      {/* Pole wyszukiwania + lista podpowiedzi + przycisk GPS */}
      <div className="relative flex flex-col gap-3 sm:flex-row">
        <div className="relative w-full">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            type="text"
            value={query}
            onFocus={() => {
              if (suggestions.length > 0) setIsDropdownOpen(true)
            }}
            onChange={(e) => {
              const nextText = e.target.value
              setQuery(nextText)
              onChange({ address: nextText, lat: null, lng: null })
            }}
            placeholder="np. Pilotów 11, Wrzeszcz PKP, Długi Targ..."
            className="w-full rounded-xl border border-border bg-bg py-3 pr-10 pl-10 text-base outline-none focus:border-accent"
          />
          {isSearching && (
            <Loader2 className="absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 animate-spin text-accent" />
          )}

          {/* Rozwijana lista dopasowanych adresów */}
          {isDropdownOpen && suggestions.length > 0 && (
            <ul className="absolute right-0 left-0 z-30 mt-1.5 max-h-60 overflow-y-auto rounded-2xl border-2 border-accent bg-surface py-1.5 shadow-xl">
              {suggestions.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => handleSelectSuggestion(item)}
                    className="flex w-full cursor-pointer flex-col items-start px-4 py-2.5 text-left transition hover:bg-accent-soft/50"
                  >
                    <span className="text-sm font-semibold text-ink">{item.label}</span>
                    {item.subtitle && <span className="text-xs text-muted">{item.subtitle}</span>}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <button
          type="button"
          onClick={handleGetGps}
          className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl bg-accent px-5 py-3 text-sm font-semibold text-white transition hover:opacity-90"
        >
          <Crosshair className="h-4 w-4" />
          Użyj GPS
        </button>
      </div>

      {/* Szybki wybór dzielnicy */}
      <div className="mt-3 flex flex-wrap gap-2">
        {GDANSK_DISTRICTS.map((d) => {
          const active = value.address === d.name
          return (
            <button
              key={d.name}
              type="button"
              onClick={() => {
                skipNextFetchRef.current = true
                setQuery(d.name)
                setIsDropdownOpen(false)
                setGeoStatus(`Wybrano dzielnicę: ${d.name}`)
                onChange({ address: d.name, lat: d.lat, lng: d.lng })
              }}
              className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition ${
                active
                  ? 'border-accent bg-accent text-white'
                  : 'border-border bg-bg text-ink hover:border-accent'
              }`}
            >
              {d.name}
            </button>
          )
        })}
      </div>

      {/* Interaktywna mapa Gdańska – kliknięcie stawia pinezkę */}
      <div className="relative isolate z-0 mt-4 overflow-hidden rounded-2xl border border-border">
        <div ref={mapContainerRef} className="h-48 w-full sm:h-56" />
      </div>

      {geoStatus && <p className="mt-2 text-xs text-muted">{geoStatus}</p>}
      {error && <p className="mt-2 text-sm font-medium text-red-600">{error}</p>}
    </div>
  )
}