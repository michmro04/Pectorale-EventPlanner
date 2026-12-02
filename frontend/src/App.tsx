import { useRef, useState } from 'react'
import { LanguageProvider, useLanguage } from './i18n/LanguageContext'
import { SeniorProvider, useSenior } from './i18n/SeniorContext'
import { SeniorClickMarker } from './components/SeniorClickMarker'
import { AccessibilityBar } from './components/AccessibilityBar'
import { StartChoice } from './components/StartChoice'
import { KnownForm } from './components/KnownForm'
import { DiscoveryQuiz } from './components/DiscoveryQuiz'
import { DayRoadmap } from './components/DayRoadmap'
import { VoiceAssistant, type VoicePreferences } from './components/VoiceAssistant'
import { describeProgress, fetchPlanFromVoice, mergePreferences } from './utils/voicePlan'
import type { PlanSessionData } from './types/plan'

type Screen = 'start' | 'known' | 'quiz' | 'result'

function AppContent() {
  const [screen, setScreen] = useState<Screen>('start')
  const [session, setSession] = useState<PlanSessionData | null>(null)
  const { t } = useLanguage()
  const { isSenior, setSenior } = useSenior()

  // Preferencje zebrane głosowo (ref, żeby narzędzia agenta zawsze widziały aktualny stan)
  const voicePrefsRef = useRef<VoicePreferences>({})

  const handlePlanReady = (data: PlanSessionData) => {
    setSession(data)
    setScreen('result')
  }

  const handleVoiceSetPreferences = (prefs: VoicePreferences) => {
    voicePrefsRef.current = mergePreferences(voicePrefsRef.current, prefs)
    return describeProgress(voicePrefsRef.current)
  }

  const handleVoiceSubmit = async () => {
    try {
      const { session: plan, agentReply } = await fetchPlanFromVoice(voicePrefsRef.current)
      if (plan) handlePlanReady(plan)
      return agentReply
    } catch (err) {
      return `Search failed: ${err instanceof Error ? err.message : String(err)}. Tell the user and offer to try again.`
    }
  }
  const bgStep = screen === 'start' ? '1' : screen === 'result' ? '3' : '2'

  return (
    <div data-bg-step={bgStep} className="app-bg-shell min-h-screen bg-bg text-ink">
      <AccessibilityBar />
      {/* Asystent głosowy dostępny na każdym ekranie */}
      {!isSenior && (
        <VoiceAssistant
          onStart={() => {
            voicePrefsRef.current = {}
          }}
          onSetPreferences={handleVoiceSetPreferences}
          onSubmit={handleVoiceSubmit}
        />
      )}

      {/* Tryb seniora: kółko w miejscu każdego kliknięcia */}
      <SeniorClickMarker />

      {isSenior && screen !== 'start' && (
        <div className="mx-auto max-w-4xl px-4 pt-4 sm:px-6">
          <button
            type="button"
            onClick={() => setSenior(false)}
            className="btn-gdansk-secondary w-full px-5 py-3 text-base"
          >
            {t.seniorExit}
          </button>
        </div>
      )}

      {screen === 'start' && (
        <StartChoice
          onSelect={(mode) => {
            setSenior(false)
            setScreen(mode)
          }}
          onSenior={() => {
            setSenior(true)
            setScreen('quiz')
          }}
        />
      )}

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
      <SeniorProvider>
        <AppContent />
      </SeniorProvider>
    </LanguageProvider>
  )
}