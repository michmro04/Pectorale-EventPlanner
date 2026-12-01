import { useState } from 'react'
import { AccessibilityBar } from './components/AccessibilityBar'
import { StartChoice } from './components/StartChoice'
import { KnownForm } from './components/KnownForm'
import { DiscoveryQuiz } from './components/DiscoveryQuiz'
import { DayRoadmap } from './components/DayRoadmap'
import type { DayPlanResponse } from './types/plan'

type Screen = 'start' | 'known' | 'quiz' | 'roadmap'

export default function App() {
  const [screen, setScreen] = useState<Screen>('start')
  const [plan, setPlan] = useState<DayPlanResponse | null>(null)
  const API_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'

  return (
    <div className="min-h-screen bg-bg text-ink">
      <AccessibilityBar />

      {screen === 'start' && <StartChoice onSelect={(mode) => setScreen(mode)} />}

      {screen === 'known' && (
        <KnownForm
          onBackToStart={() => setScreen('start')}
          onComplete={(generatedPlan) => {
            setPlan(generatedPlan)
            setScreen('roadmap')
          }}
        />
      )}

      {screen === 'quiz' && (
        <DiscoveryQuiz
          onBackToStart={() => setScreen('start')}
          onComplete={(generatedPlan) => {
            setPlan(generatedPlan)
            setScreen('roadmap')
          }}
        />
      )}

      {screen === 'roadmap' && plan && (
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
      )}
    </div>
  )
}