import { useState } from 'react'
import { AccessibilityBar } from './components/AccessibilityBar'
import { StartChoice } from './components/StartChoice'
import { KnownForm } from './components/KnownForm'
import { DiscoveryQuiz } from './components/DiscoveryQuiz'
import { DayRoadmap } from './components/DayRoadmap'
import type { DayPlanResponse } from './types/plan'

type Screen = 'start' | 'known' | 'quiz' | 'result'

function isDayPlanResponse(data: unknown): data is DayPlanResponse {
  return (
    typeof data === 'object' &&
    data !== null &&
    'events' in data &&
    Array.isArray((data as DayPlanResponse).events)
  )
}

export default function App() {
  const [screen, setScreen] = useState<Screen>('start')
  const [rawResponse, setRawResponse] = useState<unknown>(null)
  const [showDebugJson, setShowDebugJson] = useState(false)
  const API_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'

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
        <>
          {isDayPlanResponse(rawResponse) ? (
            <>
              <div className="mx-auto max-w-4xl px-4 pt-4 sm:px-8">
                <button
                  type="button"
                  onClick={() => setShowDebugJson((prev) => !prev)}
                  className="cursor-pointer rounded-lg border border-border bg-surface px-3 py-1 text-xs font-semibold text-muted hover:border-accent hover:text-ink"
                >
                  {showDebugJson ? 'Ukryj surowy JSON z backendu' : 'Pokaż surowy JSON z backendu'}
                </button>
                {showDebugJson && (
                  <pre className="mt-2 max-h-64 overflow-auto rounded-xl border border-border bg-surface p-4 text-xs">
                    {JSON.stringify(rawResponse, null, 2)}
                  </pre>
                )}
              </div>

              <DayRoadmap
                plan={rawResponse}
                onReset={() => {
                  setRawResponse(null)
                  setScreen('start')
                }}
                onSwapEvent={async (eventId) => {
                  const res = await fetch(`${API_URL}/api/plan/swap`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ plan: rawResponse, event_id: eventId }),
                  })
                  if (res.ok) setRawResponse(await res.json())
                }}
                onUpdateStartTime={async (newStartTime) => {
                  const res = await fetch(`${API_URL}/api/plan/retime`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ plan: rawResponse, start_time: newStartTime }),
                  })
                  if (res.ok) setRawResponse(await res.json())
                }}
                onQuickModify={async (command) => {
                  const res = await fetch(`${API_URL}/api/plan/modify`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ plan: rawResponse, command }),
                  })
                  if (res.ok) setRawResponse(await res.json())
                }}
              />
            </>
          ) : (
            <div className="mx-auto max-w-3xl px-4 py-8 sm:px-8">
              <button
                type="button"
                onClick={() => setScreen('start')}
                className="mb-6 cursor-pointer text-sm font-medium text-muted hover:text-ink"
              >
                ← Wróć na start
              </button>
              <h2 className="text-2xl font-bold">Odebrano odpowiedź JSON z backendu:</h2>
              <p className="mt-1 text-sm text-muted">
                Struktura różni się od szablonu roadmapy — skopiuj poniższy JSON, żeby dopasować widok końcowy.
              </p>
              <pre className="mt-4 overflow-x-auto rounded-2xl border-2 border-border bg-surface p-5 text-xs sm:text-sm">
                {JSON.stringify(rawResponse, null, 2)}
              </pre>
            </div>
          )}
        </>
      )}
    </div>
  )
}