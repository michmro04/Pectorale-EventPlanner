import { Accessibility, ArrowRight } from 'lucide-react'
import { useLanguage } from '../i18n/LanguageContext'
import {
  GdanskCoatOfArms,
  GdanskCraneIcon,
  HanseaticCompassIcon,
  HanseaticDivider,
  NeptuneTridentIcon,
} from './GdanskMotifs'

interface StartChoiceProps {
  onSelect: (mode: 'known' | 'quiz') => void
  onSenior: () => void
}

export function StartChoice({ onSelect, onSenior }: StartChoiceProps) {
  const { t } = useLanguage()

  return (
    <div className="mx-auto flex min-h-[calc(100vh-3.5rem)] max-w-4xl flex-col justify-center px-4 py-10 sm:px-6">
      <div className="gdansk-panel mb-7 rounded-2xl px-7 py-7 text-center sm:px-10 sm:py-9">
        <div className="mb-3 flex justify-center text-[var(--theme-gold)]">
          <GdanskCoatOfArms className="h-20 w-auto sm:h-24" />
        </div>

        <span className="inline-flex items-center gap-2 rounded-lg border border-[var(--theme-gold)] bg-accent-soft px-4 py-1 text-xs font-bold uppercase tracking-wider text-accent sm:text-sm">
          <GdanskCraneIcon className="h-4 w-4" />
          {t.appBadge}
        </span>

        <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-5xl">
          {t.startTitle}
        </h1>

        <HanseaticDivider className="my-4 w-full" />

        <p className="mx-auto max-w-2xl text-base font-medium text-muted sm:text-lg">
          {t.startSubtitle}
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <button
          type="button"
          onClick={() => onSelect('known')}
          className="gdansk-panel group flex cursor-pointer flex-col items-start rounded-2xl p-6 text-left transition duration-150 hover:-translate-y-1 hover:border-accent sm:p-8"
        >
          <div className="mb-4 flex w-full items-center justify-between">
            <div className="rounded-xl border border-[var(--theme-gold)] bg-accent-soft p-3 text-accent">
              <HanseaticCompassIcon className="h-7 w-7" />
            </div>
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-bg text-accent transition group-hover:border-accent group-hover:bg-accent group-hover:text-white">
              <ArrowRight className="h-5 w-5" />
            </span>
          </div>

          <h2 className="text-xl font-extrabold sm:text-2xl">{t.knownTitle}</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted sm:text-base">
            {t.knownDesc}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onSelect('quiz')}
          className="gdansk-panel group flex cursor-pointer flex-col items-start rounded-2xl p-6 text-left transition duration-150 hover:-translate-y-1 hover:border-accent sm:p-8"
        >
          <div className="mb-4 flex w-full items-center justify-between">
            <div className="rounded-xl border border-[var(--theme-gold)] bg-accent-soft p-3 text-accent">
              <NeptuneTridentIcon className="h-7 w-7" />
            </div>
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-bg text-accent transition group-hover:border-accent group-hover:bg-accent group-hover:text-white">
              <ArrowRight className="h-5 w-5" />
            </span>
          </div>

          <h2 className="text-xl font-extrabold sm:text-2xl">{t.quizTitle}</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted sm:text-base">
            {t.quizDesc}
          </p>
        </button>
      </div>

      {/* Wejście do trybu seniora: pełna szerokość, największy tekst na ekranie */}
      <button
        type="button"
        onClick={onSenior}
        className="btn-gdansk-primary mt-6 w-full flex-col gap-2 rounded-2xl px-6 py-7 text-center sm:flex-row sm:gap-5 sm:text-left"
      >
        <Accessibility className="h-14 w-14 shrink-0" />
        <span>
          <span className="block text-2xl font-extrabold sm:text-3xl">{t.seniorTitle}</span>
          <span className="mt-1 block text-lg font-semibold opacity-90">{t.seniorDesc}</span>
        </span>
      </button>
    </div>
  )
}