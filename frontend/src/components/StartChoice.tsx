import { Compass, Sparkles } from 'lucide-react'
import { useLanguage } from '../i18n/LanguageContext'

interface StartChoiceProps {
  onSelect: (mode: 'known' | 'quiz') => void
}

export function StartChoice({ onSelect }: StartChoiceProps) {
  const { t } = useLanguage()

  return (
    <div className="mx-auto flex min-h-screen max-w-4xl flex-col justify-center px-6 py-12">
      <div className="mb-10 text-center">
        <span className="inline-block rounded-full bg-accent-soft px-4 py-1 text-sm font-semibold text-accent">
          {t.appBadge}
        </span>
        <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-5xl">{t.startTitle}</h1>
        <p className="mt-3 text-lg text-muted">{t.startSubtitle}</p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <button
          type="button"
          onClick={() => onSelect('known')}
          className="group flex cursor-pointer flex-col items-start rounded-3xl border-2 border-border bg-surface p-8 text-left shadow-sm transition hover:-translate-y-1 hover:border-accent hover:shadow-md"
        >
          <div className="mb-5 rounded-2xl bg-accent-soft p-3 text-accent">
            <Compass className="h-8 w-8" />
          </div>
          <h2 className="text-2xl font-bold">{t.knownTitle}</h2>
          <p className="mt-2 text-muted">{t.knownDesc}</p>
        </button>

        <button
          type="button"
          onClick={() => onSelect('quiz')}
          className="group flex cursor-pointer flex-col items-start rounded-3xl border-2 border-border bg-surface p-8 text-left shadow-sm transition hover:-translate-y-1 hover:border-accent hover:shadow-md"
        >
          <div className="mb-5 rounded-2xl bg-accent-soft p-3 text-accent">
            <Sparkles className="h-8 w-8" />
          </div>
          <h2 className="text-2xl font-bold">{t.quizTitle}</h2>
          <p className="mt-2 text-muted">{t.quizDesc}</p>
        </button>
      </div>
    </div>
  )
}