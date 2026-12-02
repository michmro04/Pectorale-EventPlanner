import { useEffect, useRef, useState } from 'react'
import { LanguageProvider } from './i18n/LanguageContext'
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
import {
  describeAppContext,
  describeProgress,
  fetchPlanFromVoice,
  mergePreferences,
  preferencesFromSession,
} from './utils/voicePlan'
import { callVoiceControl, waitForVoiceControls } from './utils/voiceBridge'
import type { PlanSessionData } from './types/plan'

type Screen = 'start' | 'known' | 'quiz' | 'result'

function AppContent() {
  const [screen, setScreen] = useState<Screen>('start')
  const [session, setSession] = useState<PlanSessionData | null>(null)
  const { t } = useLanguage()
  const { isSenior, setSenior } = useSenior()

  // Zmienia się przy każdym planie z agenta -> ekran wyników montuje się od nowa
  // (reset indeksu wydarzenia, godziny wyjścia itd.)
  const [planVersion, setPlanVersion] = useState(0)

  // Preferencje zebrane głosowo (ref, żeby narzędzia agenta zawsze widziały aktualny stan)
  const voicePrefsRef = useRef<VoicePreferences>({})
  // Aktualny plan dla narzędzi agenta (callbacki mogą żyć dłużej niż jeden render)
  const sessionRef = useRef<PlanSessionData | null>(null)
  useEffect(() => {
    sessionRef.current = session
  }, [session])

  const handlePlanReady = (data: PlanSessionData) => {
    setSession(data)
    setScreen('result')
  }

  // Start rozmowy: jeśli na ekranie jest już plan, agent zaczyna od jego preferencji
  const lastVoicePlanRef = useRef<PlanSessionData | null>(null)
  const handleVoiceStart = () => {
    if (screen !== 'result' || !session) {
      voicePrefsRef.current = {}
    } else if (session !== lastVoicePlanRef.current) {
      // Plan z formularza/quizu albo edytowany ręcznie -> odtwarzamy preferencje z planu
      voicePrefsRef.current = preferencesFromSession(session)
    }
    // else: to nadal plan z poprzedniej rozmowy głosowej -> zostają dokładne preferencje głosowe
  }

  // Aktualny ekran dla narzędzi agenta (zmienia się w trakcie jednej tury rozmowy)
  const screenRef = useRef<Screen>(screen)
  useEffect(() => {
    screenRef.current = screen
  }, [screen])

  const goTo = (next: Screen) => {
    screenRef.current = next
    setScreen(next)
  }

  const handleVoiceSetPreferences = async (prefs: VoicePreferences) => {
    voicePrefsRef.current = mergePreferences(voicePrefsRef.current, prefs)
    // Na ekranie formularza agent wypełnia pola na żywo
    if (screenRef.current === 'known') {
      await callVoiceControl('form', 'apply', JSON.stringify(voicePrefsRef.current))
    }
    return describeProgress(voicePrefsRef.current)
  }

  // Przewijanie strony głosem (o ~80% wysokości okna)
  const scrollPage = (action: string): string => {
    const step = Math.round(window.innerHeight * 0.8)
    const max = document.documentElement.scrollHeight - window.innerHeight
    const target =
      action === 'scroll_top' ? 0
      : action === 'scroll_bottom' ? max
      : action === 'scroll_up' ? Math.max(0, window.scrollY - step)
      : Math.min(max, window.scrollY + step)
    window.scrollTo({ top: target, behavior: 'smooth' })
    if (max <= 0) return 'The whole page already fits on screen; nothing to scroll.'
    if (target >= max) return 'Scrolled to the bottom of the page.'
    if (target <= 0) return 'Scrolled to the top of the page.'
    return `Scrolled. Position: ${Math.round((target / max) * 100)}% of the page.`
  }

  // Jedno narzędzie agenta do sterowania całą aplikacją: app_action(action, value)
  const handleAppAction = async (action: string, value?: string): Promise<string> => {
    const notOpen = (what: string) => `The ${what} is not open right now (current screen: ${screenRef.current}).`
    switch (action) {
      case 'go_home':
        goTo('start')
        return 'Showing the main page. The user can choose the form, the quiz, or keep talking to you.'
      case 'open_form': {
        goTo('known')
        if (await waitForVoiceControls('form')) {
          if (Object.keys(voicePrefsRef.current).length) {
            await callVoiceControl('form', 'apply', JSON.stringify(voicePrefsRef.current))
          }
        }
        return 'The preferences form is open. Every set_preference call now fills it live. Ask the user for missing fields, then call app_action form_submit (or submit_preferences).'
      }
      case 'open_quiz': {
        goTo('quiz')
        await waitForVoiceControls('quiz')
        return (await callVoiceControl('quiz', 'get_state')) ?? notOpen('quiz')
      }
      case 'open_results':
        if (!sessionRef.current) return 'There is no plan yet. Collect preferences first.'
        goTo('result')
        await waitForVoiceControls('results')
        return (await callVoiceControl('results', 'get_state')) ?? notOpen('results screen')
      case 'next_event':
      case 'show_event':
        return (await callVoiceControl('results', action, value)) ?? notOpen('results screen')
      case 'plan_b':
      case 'plan_a':
        return (await callVoiceControl('plan_b', action)) ?? notOpen('results screen')
      case 'quiz_answer':
        return (await callVoiceControl('quiz', 'answer', value)) ?? notOpen('quiz')
      case 'quiz_back':
        return (await callVoiceControl('quiz', 'back')) ?? notOpen('quiz')
      case 'quiz_location':
        return (await callVoiceControl('quiz', 'set_location', value)) ?? notOpen('quiz')
      case 'set_language':
      case 'set_theme':
      case 'high_contrast':
      case 'font_size':
        return (await callVoiceControl('a11y', action, value)) ?? 'Accessibility bar is not available.'
      case 'scroll_down':
      case 'scroll_up':
      case 'scroll_top':
      case 'scroll_bottom':
        return scrollPage(action)
      case 'form_submit':
        return (await callVoiceControl('form', 'submit')) ?? notOpen('form')
      case 'get_state': {
        const s = screenRef.current
        if (s === 'quiz') return (await callVoiceControl('quiz', 'get_state')) ?? notOpen('quiz')
        if (s === 'result') return (await callVoiceControl('results', 'get_state')) ?? notOpen('results screen')
        return describeAppContext(s, sessionRef.current, voicePrefsRef.current)
      }
      default:
        return `Unknown action "${action}". Allowed: go_home, open_form, open_quiz, open_results, next_event, show_event, plan_b, plan_a, quiz_answer, quiz_back, quiz_location, form_submit, set_language, set_theme, high_contrast, font_size, scroll_down, scroll_up, scroll_top, scroll_bottom, get_state.`
    }
  }

  const handleVoiceSubmit = async () => {
    try {
      const { session: plan, agentReply } = await fetchPlanFromVoice(
        voicePrefsRef.current,
        sessionRef.current?.startLocation
      )
      if (plan) {
        lastVoicePlanRef.current = plan
        setPlanVersion((v) => v + 1)
        handlePlanReady(plan)
      }
      return agentReply
    } catch (err) {
      return `Search failed: ${err instanceof Error ? err.message : String(err)}. Tell the user and offer to try again.`
    }
  }

  // Wywoływane przy starcie rozmowy (po handleVoiceStart), więc widzi już odtworzone preferencje
  const getAppContext = () => describeAppContext(screen, session, voicePrefsRef.current)
  const bgStep = screen === 'start' ? '1' : screen === 'result' ? '3' : '2'

  return (
    <div data-bg-step={bgStep} className="app-bg-shell min-h-screen bg-bg text-ink">
      <AccessibilityBar />
      {/* Asystent głosowy dostępny na każdym ekranie */}
      {!isSenior && (
        <VoiceAssistant
          onStart={handleVoiceStart}
          getAppContext={getAppContext}
          onSetPreferences={handleVoiceSetPreferences}
          onSubmit={handleVoiceSubmit}
          onAppAction={handleAppAction}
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
          key={planVersion}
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