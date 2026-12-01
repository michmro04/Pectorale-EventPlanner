import { useState } from 'react'
import { AccessibilityBar } from './components/AccessibilityBar'
import { StartChoice } from './components/StartChoice'
import { KnownForm } from './components/KnownForm'
import { DiscoveryQuiz } from './components/DiscoveryQuiz'

type Screen = 'start' | 'known' | 'quiz' | 'result'

export interface BackendEventItem {
  Title: string
  Hour: string
  Address: string
  Coordinates: [number, number] | null
  Description: string
  Offers: string
  Category: string
  Tags: string[]
  score: number
}

function isBackendEventList(data: unknown): data is BackendEventItem[] {
  return Array.isArray(data)
}

export default function App() {
  const [screen, setScreen] = useState<Screen>('start')
  const [rawResponse, setRawResponse] = useState<unknown>(null)
  const [showDebugJson, setShowDebugJson] = useState(false)

  const handleBackendResponse = (data: unknown) => {
    setRawResponse(data)
    setScreen('result')
  }

  return (
    <div className="min-h-screen bg-bg text-ink">
      <AccessibilityBar />

      {screen === 'start' && <StartChoice onSelect={(mode) => setScreen(mode)} />}

      {screen === 'known' && (
        <KnownForm
          onBackToStart={() => setScreen('start')}
          onComplete={handleBackendResponse}
        />
      )}

      {screen === 'quiz' && (
        <DiscoveryQuiz
          onBackToStart={() => setScreen('start')}
          onComplete={handleBackendResponse}
        />
      )}

      {screen === 'result' && (
        <div className="mx-auto max-w-4xl px-4 py-8 sm:px-8">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                setRawResponse(null)
                setScreen('start')
              }}
              className="cursor-pointer text-sm font-medium text-muted hover:text-ink"
            >
              ← Wróć na start
            </button>

            <button
              type="button"
              onClick={() => setShowDebugJson((prev) => !prev)}
              className="cursor-pointer rounded-lg border border-border bg-surface px-3 py-1 text-xs font-semibold text-muted hover:border-accent hover:text-ink"
            >
              {showDebugJson ? 'Ukryj surowy JSON' : 'Pokaż surowy JSON'}
            </button>
          </div>

          {showDebugJson && (
            <pre className="mb-6 max-h-72 overflow-auto rounded-2xl border border-border bg-surface p-4 text-xs">
              {JSON.stringify(rawResponse, null, 2)}
            </pre>
          )}

          {isBackendEventList(rawResponse) ? (
            rawResponse.length === 0 ? (
              <div className="rounded-2xl border-2 border-border bg-surface p-6 text-center">
                <p className="font-semibold">Backend zwrócił pustą listę wydarzeń.</p>
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                <h1 className="text-2xl font-bold sm:text-3xl">
                  Dopasowane propozycje ({rawResponse.length})
                </h1>

                {rawResponse.map((ev, idx) => (
                  <article
                    key={`${ev.Title}-${idx}`}
                    className="rounded-2xl border-2 border-border bg-surface p-5 shadow-sm sm:p-6"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="rounded-lg bg-accent-soft px-2.5 py-1 text-xs font-bold text-accent">
                        {ev.Category || 'Wydarzenie'}
                      </span>
                      <span className="text-xs font-semibold text-muted">
                        Dopasowanie (score): <strong>{ev.score}</strong>
                      </span>
                    </div>

                    <h2 className="mt-2 text-xl font-bold sm:text-2xl">{ev.Title}</h2>

                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
                      <span>
                        <strong>Kiedy:</strong> {ev.Hour || 'brak danych'}
                      </span>
                      <span>
                        <strong>Gdzie:</strong> {ev.Address || 'brak danych'}
                      </span>
                      <span>
                        <strong>Bilety:</strong> {ev.Offers || 'brak danych'}
                      </span>
                    </div>

                    {ev.Description && (
                      <p className="mt-3 line-clamp-4 text-sm text-muted">{ev.Description}</p>
                    )}

                    {ev.Tags?.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {ev.Tags.map((tag) => (
                          <span
                            key={tag}
                            className="rounded-full border border-border bg-bg px-2.5 py-0.5 text-xs text-muted"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )
          ) : (
            <pre className="overflow-x-auto rounded-2xl border-2 border-border bg-surface p-5 text-xs sm:text-sm">
              {JSON.stringify(rawResponse, null, 2)}
            </pre>
          )}
        </div>
      )}
    </div>
  )
}