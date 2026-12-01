import { useState } from 'react'
import { StartChoice } from './components/StartChoice'
import { DiscoveryQuiz } from './components/DiscoveryQuiz'
import { DayRoadmap } from './components/DayRoadmap'
import type { DayPlanResponse } from './types/plan'

type Screen = 'start' | 'known' | 'quiz' | 'roadmap'

export default function App() {
  const [screen, setScreen] = useState<Screen>('start')
  const [plan, setPlan] = useState<DayPlanResponse | null>(null)
  const API_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'

  if (screen === 'start') {
    return <StartChoice onSelect={(mode) => setScreen(mode)} />
  }

  if (screen === 'known') {
    return (
      <div className="mx-auto max-w-2xl p-8">
        <button
          type="button"
          onClick={() => setScreen('start')}
          className="mb-6 cursor-pointer text-sm text-muted hover:text-ink"
        >
          ← Wróć
        </button>
        <h2 className="text-2xl font-bold">Formularz „Wiem, co chcę robić”</h2>
        <p className="mt-2 text-muted">Tutaj wstawimy formularz z czasem, startem i budżetem.</p>
      </div>
    )
  }

  if (screen === 'quiz') {
    return (
      <DiscoveryQuiz
        onBackToStart={() => setScreen('start')}
        onComplete={(generatedPlan) => {
          setPlan(generatedPlan)
          setScreen('roadmap')
        }}
      />
    )
  }

  if (plan) {
    return (
      <DayRoadmap
        plan={plan}
        onReset={() => setScreen('start')}
        onSwapEvent={async (eventId) => {
          const res = await fetch(`${API_URL}/api/plan/swap`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ plan, event_id: eventId }),
          })
          if (res.ok) setPlan(await res.json())
        }}
        onUpdateStartTime={async (newStartTime) => {
          const res = await fetch(`${API_URL}/api/plan/retime`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ plan, start_time: newStartTime }),
          })
          if (res.ok) setPlan(await res.json())
        }}
        onQuickModify={async (command) => {
          const res = await fetch(`${API_URL}/api/plan/modify`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ plan, command }),
          })
          if (res.ok) setPlan(await res.json())
        }}
      />
    )
  }

  return null
}