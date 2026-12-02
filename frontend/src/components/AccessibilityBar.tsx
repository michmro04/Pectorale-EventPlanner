import { useEffect, useState } from 'react'
import { Contrast, Globe, Moon, Sun, Type } from 'lucide-react'
import { useLanguage } from '../i18n/LanguageContext'
import { useVoiceControls } from '../utils/voiceBridge'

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
    // ignoruj błędy odczytu
  }
  return { scheme: 'light', highContrast: false, fontSize: 'medium' }
}

export function AccessibilityBar() {
  const [prefs, setPrefs] = useState<SavedPrefs>(loadInitialPrefs)
  const { lang, setLang, t } = useLanguage()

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

  // Sterowanie głosowe ustawieniami dostępności
  const describe = (p: SavedPrefs) =>
    `Accessibility now: language ${lang}, theme ${p.scheme}, high contrast ${p.highContrast ? 'on' : 'off'}, font size ${p.fontSize}.`
  const isOn = (v?: string) => !/^(off|false|0|no|wył|nie)/i.test(String(v ?? 'on').trim())
  useVoiceControls('a11y', {
    set_language: (value) => {
      const v = String(value ?? '').trim().toLowerCase()
      const code = v.startsWith('pl') || v.startsWith('pol') ? 'pl' : v.startsWith('en') || v.startsWith('ang') ? 'en' : v.startsWith('u') ? 'uk' : null
      if (!code) return 'Unknown language. Use pl, en or uk.'
      setLang(code)
      const name = code === 'pl' ? 'Polish' : code === 'en' ? 'English' : 'Ukrainian'
      return `Interface language switched to ${name}. From now on speak ${name} with the user.`
    },
    set_theme: (value) => {
      const scheme: ColorScheme = /dark|ciem|темн/i.test(String(value)) ? 'dark' : 'light'
      const next = { ...prefs, scheme }
      setPrefs(next)
      return describe(next)
    },
    high_contrast: (value) => {
      const next = { ...prefs, highContrast: isOn(value) }
      setPrefs(next)
      return describe(next)
    },
    font_size: (value) => {
      const v = String(value ?? '').trim().toLowerCase()
      const order: FontSize[] = ['small', 'medium', 'large']
      let fontSize: FontSize | null =
        /small|mał|мал|a-/.test(v) ? 'small' : /large|big|duż|вели|a\+/.test(v) ? 'large' : /medium|śred|серед/.test(v) ? 'medium' : null
      // "bigger" / "smaller" -> krok w górę / w dół
      if (/bigger|larger|więks|increase|\+$/.test(v)) fontSize = order[Math.min(2, order.indexOf(prefs.fontSize) + 1)]
      if (/smaller|mniejs|decrease/.test(v)) fontSize = order[Math.max(0, order.indexOf(prefs.fontSize) - 1)]
      if (!fontSize) return 'Unknown size. Use small, medium, large, bigger or smaller.'
      const next = { ...prefs, fontSize }
      setPrefs(next)
      return describe(next)
    },
    get_state: () => describe(prefs),
  })

  return (
    <header
      aria-label={t.a11yBarTitle}
      className="sticky top-0 z-40 w-full border-b-2 border-border bg-surface/95 px-4 py-2.5 backdrop-blur"
    >
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
        <span className="text-xs font-bold uppercase tracking-wider text-muted">
          {t.a11yBarTitle}
        </span>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          {/* Język: PL / UA */}
          <div
            role="group"
            aria-label={t.langLabel}
            className="inline-flex items-center rounded-xl border border-border bg-bg p-0.5"
          >
            <span className="px-2 text-muted" aria-hidden="true">
              <Globe className="h-3.5 w-3.5" />
            </span>
            {(
              [
                { code: 'pl', badge: 'PL' },
                { code: 'uk', badge: 'UA' },
                { code:'en', badge: 'EN'}
              ] as const
            ).map((item) => (
              <button
                key={item.code}
                type="button"
                aria-pressed={lang === item.code}
                onClick={() => setLang(item.code)}
                className={`cursor-pointer rounded-lg px-2.5 py-1 text-xs font-bold uppercase transition ${
                  lang === item.code ? 'bg-accent text-white' : 'text-ink hover:bg-surface'
                }`}
              >
                {item.badge}
              </button>
            ))}
          </div>

          {/* Motyw: Jasny / Ciemny */}
          <div
            role="group"
            aria-label={t.themeGroupLabel}
            className="inline-flex rounded-xl border border-border bg-bg p-0.5"
          >
            <button
              type="button"
              aria-pressed={prefs.scheme === 'light'}
              onClick={() => setPrefs((p) => ({ ...p, scheme: 'light' }))}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                prefs.scheme === 'light' ? 'bg-accent text-white' : 'text-ink hover:bg-surface'
              }`}
            >
              <Sun className="h-3.5 w-3.5" />
              {t.light}
            </button>
            <button
              type="button"
              aria-pressed={prefs.scheme === 'dark'}
              onClick={() => setPrefs((p) => ({ ...p, scheme: 'dark' }))}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                prefs.scheme === 'dark' ? 'bg-accent text-white' : 'text-ink hover:bg-surface'
              }`}
            >
              <Moon className="h-3.5 w-3.5" />
              {t.dark}
            </button>
          </div>

          {/* Wysoki kontrast */}
          <button
            type="button"
            aria-pressed={prefs.highContrast}
            onClick={() => setPrefs((p) => ({ ...p, highContrast: !p.highContrast }))}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
              prefs.highContrast
                ? 'border-accent bg-accent text-white'
                : 'border-border bg-bg text-ink hover:border-accent'
            }`}
          >
            <Contrast className="h-3.5 w-3.5" />
            {t.highContrast}: {prefs.highContrast ? t.on : t.off}
          </button>

          {/* Rozmiar czcionki */}
          <div
            role="group"
            aria-label={t.fontGroupLabel}
            className="inline-flex items-center rounded-xl border border-border bg-bg p-0.5"
          >
            <span className="px-2 text-muted" aria-hidden="true">
              <Type className="h-3.5 w-3.5" />
            </span>
            {(
              [
                { id: 'small', label: t.fontSmall, badge: 'A-' },
                { id: 'medium', label: t.fontMedium, badge: 'A' },
                { id: 'large', label: t.fontLarge, badge: 'A+' },
              ] as const
            ).map((item) => {
              const active = prefs.fontSize === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setPrefs((p) => ({ ...p, fontSize: item.id }))}
                  className={`cursor-pointer rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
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