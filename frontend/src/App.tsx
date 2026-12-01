import { useState } from 'react'
import { StartChoice } from './components/StartChoice'
import { DiscoveryQuiz, type QuizPayload } from './components/DiscoveryQuiz'

type Screen = 'start' | 'known' | 'quiz' | 'result'

export default function App() {
  const [screen, setScreen] = useState<Screen>('start')
  const [quizResult, setQuizResult] = useState<QuizPayload | null>(null)

  if (screen === 'start') {
    return <StartChoice onSelect={(mode) => setScreen(mode)} />
  }

  if (screen === 'known') {
    return (
      <div className="mx-auto max-w-2xl p-8">
        <button
          type="button"
          onClick={() => setScreen('start')}
          className="mb-6 text-sm text-muted hover:text-ink cursor-pointer"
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
        onComplete={(payload) => {
          setQuizResult(payload)
          setScreen('result')
        }}
      />
    )
  }

  return (
    <div className="mx-auto max-w-2xl p-8">
      <button
        type="button"
        onClick={() => setScreen('start')}
        className="mb-6 text-sm text-muted hover:text-ink cursor-pointer"
      >
        ← Zacznij od nowa
      </button>
      <h2 className="text-2xl font-bold">Paczka JSON gotowa dla backendu:</h2>
      <pre className="mt-4 overflow-x-auto rounded-2xl border border-border bg-surface p-5 text-sm">
        {JSON.stringify(quizResult, null, 2)}
      </pre>
    </div>
  )
}