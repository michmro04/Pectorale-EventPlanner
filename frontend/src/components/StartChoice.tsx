import { Compass, Sparkles } from 'lucide-react'

interface StartChoiceProps {
  onSelect: (mode: 'known' | 'quiz') => void
}

export function StartChoice({ onSelect }: StartChoiceProps) {
  return (
    <div className="mx-auto flex min-h-screen max-w-4xl flex-col justify-center px-6 py-12">
      <div className="mb-10 text-center">
        <span className="inline-block rounded-full bg-accent-soft px-4 py-1 text-sm font-semibold text-accent">
          Gdańsk na dziś
        </span>
        <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-5xl">
          Masz wolny czas. Jak go dziś spędzimy?
        </h1>
        <p className="mt-3 text-lg text-muted">
          Wybierz ścieżkę — w kilka kroków ułożymy gotowy plan dnia.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <button
          type="button"
          onClick={() => onSelect('known')}
          className="group flex flex-col items-start rounded-3xl border-2 border-border bg-surface p-8 text-left shadow-sm transition hover:-translate-y-1 hover:border-accent hover:shadow-md cursor-pointer"
        >
          <div className="mb-5 rounded-2xl bg-accent-soft p-3 text-accent">
            <Compass className="h-8 w-8" />
          </div>
          <h2 className="text-2xl font-bold">Wiem, co chcę robić</h2>
          <p className="mt-2 text-muted">
            Podaj czas, punkt startu, budżet i zainteresowania — od razu dostaniesz konkretny harmonogram.
          </p>
        </button>

        <button
          type="button"
          onClick={() => onSelect('quiz')}
          className="group flex flex-col items-start rounded-3xl border-2 border-border bg-surface p-8 text-left shadow-sm transition hover:-translate-y-1 hover:border-accent hover:shadow-md cursor-pointer"
        >
          <div className="mb-5 rounded-2xl bg-accent-soft p-3 text-accent">
            <Sparkles className="h-8 w-8" />
          </div>
          <h2 className="text-2xl font-bold">Nie wiem, co chcę robić</h2>
          <p className="mt-2 text-muted">
            Odpowiedz na kilka szybkich pytań w formie kafelków, a my dobierzemy plan pod Twój nastrój.
          </p>
        </button>
      </div>
    </div>
  )
}