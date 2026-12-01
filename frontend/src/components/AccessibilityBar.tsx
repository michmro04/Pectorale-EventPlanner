import { useEffect, useState } from 'react'
import { Contrast, Moon, Sun, Type } from 'lucide-react'

type ColorScheme = 'light' | 'dark'
type FontSize = 'small' | 'medium' | 'large'

const STORAGE_KEY = 'gdansk_a11y_prefs'

interface SavedPrefs {
  scheme: ColorScheme
  highContrast: boolean
  fontSize: FontSize
}

function loadInitialPrefs(): SavedPrefs {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SavedPrefs>
      return {
        scheme: parsed.scheme === 'dark' ? 'dark' : 'light',
        highContrast: Boolean(parsed.highContrast),
        fontSize:
          parsed.fontSize === 'small' || parsed.fontSize === 'large'
            ? parsed.fontSize
            : 'medium',
      }
    }
  } catch {
    // ignoruj błędy odczytu localStorage
  }
  return { scheme: 'light', highContrast: false, fontSize: 'medium' }
}

export function AccessibilityBar() {
  const [prefs, setPrefs] = useState<SavedPrefs>(loadInitialPrefs)

  useEffect(() => {
    const themeAttr = prefs.highContrast
      ? prefs.scheme === 'dark'
        ? 'hc-dark'
        : 'hc-light'
      : prefs.scheme

    document.documentElement.setAttribute('data-theme', themeAttr)
    document.documentElement.setAttribute('data-font-size', prefs.fontSize)

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs))
    } catch {
      // ignoruj błędy zapisu
    }
  }, [prefs])

  return (
    <header
      aria-label="Ustawienia dostępności"
      className="top-0 z-40 w-full border-b-2 border-border bg-surface/95 px-4 py-2.5 backdrop-blur sm:sticky"
    >
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-3 sm:justify-between">
        <span className="hidden text-xs font-bold uppercase tracking-wider text-muted sm:inline">
          Pectorale - Event Planner
        </span>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          {/* 1. Motyw: Jasny / Ciemny */}
          <div
            role="group"
            aria-label="Motyw kolorystyczny"
            className="inline-flex rounded-xl border border-border bg-bg p-0.5"
          >
            <button
              type="button"
              aria-label="Motyw jasny"
              aria-pressed={prefs.scheme === 'light'}
              onClick={() => setPrefs((p) => ({ ...p, scheme: 'light' }))}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                prefs.scheme === 'light'
                  ? 'bg-accent text-white'
                  : 'text-ink hover:bg-surface'
              }`}
            >
              <Sun className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Jasny</span>
            </button>
            <button
              type="button"
              aria-label="Motyw ciemny"
              aria-pressed={prefs.scheme === 'dark'}
              onClick={() => setPrefs((p) => ({ ...p, scheme: 'dark' }))}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                prefs.scheme === 'dark'
                  ? 'bg-accent text-white'
                  : 'text-ink hover:bg-surface'
              }`}
            >
              <Moon className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Ciemny</span>
            </button>
          </div>

          {/* 2. Wysoki kontrast (działa dla Jasnego i Ciemnego) */}
          <button
            type="button"
            aria-label="Wysoki kontrast"
            aria-pressed={prefs.highContrast}
            onClick={() => setPrefs((p) => ({ ...p, highContrast: !p.highContrast }))}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
              prefs.highContrast
                ? 'border-accent bg-accent text-white'
                : 'border-border bg-bg text-ink hover:border-accent'
            }`}
          >
            <Contrast className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">
              Wysoki kontrast: {prefs.highContrast ? 'WŁ.' : 'WYŁ.'}
            </span>
          </button>

          {/* 3. Rozmiar czcionki: Mała / Średnia / Duża */}
          <div
            role="group"
            aria-label="Rozmiar czcionki"
            className="inline-flex items-center rounded-xl border border-border bg-bg p-0.5"
          >
            <span className="px-2 text-muted" aria-hidden="true">
              <Type className="h-3.5 w-3.5" />
            </span>
            {(
              [
                { id: 'small', label: 'Mała', badge: 'A-' },
                { id: 'medium', label: 'Średnia', badge: 'A' },
                { id: 'large', label: 'Duża', badge: 'A+' },
              ] as const
            ).map((item) => {
              const active = prefs.fontSize === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-label={`Czcionka ${item.label.toLowerCase()}`}
                  aria-pressed={active}
                  onClick={() => setPrefs((p) => ({ ...p, fontSize: item.id }))}
                  className={`cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                    active ? 'bg-accent text-white' : 'text-ink hover:bg-surface'
                  }`}
                >
                  {item.badge} <span className="hidden sm:inline">({item.label})</span>
                </button>
              )
            })}
          </div>
        </div>
      </div>
    </header>
  )
}