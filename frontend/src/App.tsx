import { useState } from 'react'
import { LanguageProvider } from './i18n/LanguageContext'
import { AccessibilityBar } from './components/AccessibilityBar'
import { StartChoice } from './components/StartChoice'
import { KnownForm } from './components/KnownForm'
import { DiscoveryQuiz } from './components/DiscoveryQuiz'
import { DayRoadmap } from './components/DayRoadmap'
import type { PlanSessionData } from './types/plan'

type Screen = 'start' | 'known' | 'quiz' | 'result'

function AppContent() {
  const [screen, setScreen] = useState<Screen>('start')
  const [session, setSession] = useState<PlanSessionData | null>(null)

  const handlePlanReady = (data: PlanSessionData) => {
    setSession(data)
    setScreen('result')
  }

  const bgStep = screen === 'start' ? '1' : screen === 'result' ? '3' : '2'

  return (
    <div data-bg-step={bgStep} className="app-bg-shell min-h-screen bg-bg text-ink">
      <AccessibilityBar />

      {screen === 'start' && <StartChoice onSelect={(mode) => setScreen(mode)} />}

      {screen === 'known' && (
        <KnownForm
          onBackToStart={() => setScreen('start')}
          onComplete={handlePlanReady}
        />
      )}

      {screen === 'quiz' && (
        <DiscoveryQuiz
          onBackToStart={() => setScreen('start')}
          onComplete={handlePlanReady}
        />
      )}

      {screen === 'result' && session && (
        <DayRoadmap
          session={session}
          onSessionChange={setSession}
          onReset={() => {
            setSession(null)
            setScreen('start')
          }}
        />
      )}
    </div>
  )
}

export default function App() {
  return (
    <LanguageProvider>
      <AppContent />
    </LanguageProvider>
  )
}