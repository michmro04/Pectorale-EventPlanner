import { useState } from 'react'
import { ArrowLeft, Crosshair, MapPin } from 'lucide-react'
import {
  GDANSK_DISTRICTS,
  QUIZ_QUESTIONS,
  type ChoiceKey,
  type QuizOption,
  type QuizQuestion,
} from '../data/quizQuestions'
import type { DayPlanResponse } from '../types/plan'
import { MOCK_DAY_PLAN } from '../data/mockPlan'

export interface UserLocation {
  address: string
  lat: number | null
  lng: number | null
}

interface AnswerRecord {
  choice: ChoiceKey
  tag: string | null
}

export interface QuizPayload {
  mode: 'quiz'
  location: UserLocation
  tags: string[]
  answers: Record<number, AnswerRecord>
}

interface DiscoveryQuizProps {
  onBackToStart: () => void
  onComplete: (plan: DayPlanResponse) => void
}

function getVisibleQuestions(answers: Record<number, AnswerRecord>): QuizQuestion[] {
  return QUIZ_QUESTIONS.filter((q) => {
    if (!q.condition) return true
    return answers[q.condition.questionId]?.choice === q.condition.choice
  })
}

function pruneAnswers(raw: Record<number, AnswerRecord>): Record<number, AnswerRecord> {
  const cleaned: Record<number, AnswerRecord> = {}
  for (const q of QUIZ_QUESTIONS) {
    const condOk = !q.condition || cleaned[q.condition.questionId]?.choice === q.condition.choice
    if (condOk && raw[q.id]) {
      cleaned[q.id] = raw[q.id]
    }
  }
  return cleaned
}

export function DiscoveryQuiz({ onBackToStart, onComplete }: DiscoveryQuizProps) {
  const [step, setStep] = useState(0)
  const [answers, setAnswers] = useState<Record<number, AnswerRecord>>({})
  const [location, setLocation] = useState<UserLocation>({ address: '', lat: null, lng: null })
  const [geoStatus, setGeoStatus] = useState<string | null>(null)
  const [locationError, setLocationError] = useState<string | null>(null)
  const [isSending, setIsSending] = useState(false)

  const visibleQuestions = getVisibleQuestions(answers)
  const currentQuestion = visibleQuestions[step]
  const totalSteps = visibleQuestions.length

  const handleGetGps = () => {
    if (!navigator.geolocation) {
      setGeoStatus('Twoja przeglądarka nie obsługuje GPS — wpisz dzielnicę lub adres.')
      return
    }

    setGeoStatus('Pobieram lokalizację...')
    setLocationError(null)

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(5))
        const lng = Number(pos.coords.longitude.toFixed(5))
        setLocation((prev) => ({
          address: prev.address || `Moja lokalizacja (${lat}, ${lng})`,
          lat,
          lng,
        }))
        setGeoStatus(`Pobrano współrzędne: ${lat}, ${lng}`)
      },
      () => {
        setGeoStatus('Brak dostępu do GPS — wpisz adres lub wybierz dzielnicę poniżej.')
      },
      { enableHighAccuracy: false, timeout: 8000 }
    )
  }

  const handleSelectOption = async (option: QuizOption) => {
    if (currentQuestion.requiresLocation && !location.address.trim() && location.lat === null) {
      setLocationError('Podaj najpierw skąd ruszasz (wybierz dzielnicę, wpisz adres lub kliknij GPS).')
      return
    }
    setLocationError(null)

    const updatedAnswers = pruneAnswers({
      ...answers,
      [currentQuestion.id]: { choice: option.choice, tag: option.tag },
    })
    setAnswers(updatedAnswers)

    const nextVisible = getVisibleQuestions(updatedAnswers)
    const currentIndex = nextVisible.findIndex((q) => q.id === currentQuestion.id)

    if (currentIndex < nextVisible.length - 1) {
      setStep(currentIndex + 1)
      return
    }

    const tags = nextVisible
      .map((q) => updatedAnswers[q.id]?.tag)
      .filter((t): t is string => Boolean(t))

    const payload: QuizPayload = {
      mode: 'quiz',
      location,
      tags,
      answers: updatedAnswers,
    }

    setIsSending(true)
    const API_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'

    try {
      const response = await fetch(`${API_URL}/api/quiz`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      if (!response.ok) {
        throw new Error(`Backend zwrócił status ${response.status}`)
      }

      const planFromBackend: DayPlanResponse = await response.json()
      onComplete(planFromBackend)
    } catch {
      onComplete({
        ...MOCK_DAY_PLAN,
        start_location: location.address || 'Gdańsk',
        start_lat: location.lat,
        start_lng: location.lng,
        events: MOCK_DAY_PLAN.events.map((ev, i) =>
          i === 0
            ? {
                ...ev,
                transit_before: {
                  ...ev.transit_before,
                  from_location: location.address || 'Gdańsk',
                },
              }
            : ev
        ),
      })
    } finally {
      setIsSending(false)
    }
  }

  const handleBack = () => {
    setLocationError(null)
    if (step === 0) {
      onBackToStart()
    } else {
      setStep((prev) => prev - 1)
    }
  }

  const selectedChoice = answers[currentQuestion.id]?.choice

  return (
    <div className="flex min-h-screen w-full flex-col justify-center px-4 py-10 sm:px-8 lg:px-12">
      <div className="mb-6 flex w-full items-center justify-between">
        <button
          type="button"
          onClick={handleBack}
          className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-muted hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" />
          {step === 0 ? 'Wróć do wyboru' : 'Poprzednie pytanie'}
        </button>

        <div className="flex items-center gap-3">
          <span className="rounded-full bg-accent-soft px-3 py-1 text-xs font-semibold uppercase tracking-wide text-accent">
            {currentQuestion.category}
          </span>
          <span className="text-sm font-semibold text-muted">
            {step + 1} / {totalSteps}
          </span>
        </div>
      </div>

      <div className="mb-8 h-2 w-full overflow-hidden rounded-full bg-border">
        <div
          className="h-full rounded-full bg-accent transition-all duration-300"
          style={{ width: `${((step + 1) / totalSteps) * 100}%` }}
        />
      </div>

      <h2 className="mb-6 text-2xl font-bold sm:text-4xl">{currentQuestion.question}</h2>

      {currentQuestion.requiresLocation && (
        <div className="mb-6 w-full rounded-2xl border-2 border-border bg-surface p-5">
          <label className="mb-2 flex items-center gap-2 text-sm font-semibold">
            <MapPin className="h-4 w-4 text-accent" />
            Skąd ruszasz? (dzielnica, adres lub przystanek)
          </label>

          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              type="text"
              value={location.address}
              onChange={(e) => {
                setLocationError(null)
                setLocation((prev) => ({
                  ...prev,
                  address: e.target.value,
                  lat: null,
                  lng: null,
                }))
              }}
              placeholder="np. Zaspa, ul. Pilotów albo przystanek Wrzeszcz PKP"
              className="w-full rounded-xl border border-border bg-bg px-4 py-3 text-base outline-none focus:border-accent"
            />
            <button
              type="button"
              onClick={handleGetGps}
              className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl bg-accent px-5 py-3 text-sm font-semibold text-white transition hover:opacity-90"
            >
              <Crosshair className="h-4 w-4" />
              Użyj GPS
            </button>
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            {GDANSK_DISTRICTS.map((d) => {
              const active = location.address === d.name
              return (
                <button
                  key={d.name}
                  type="button"
                  onClick={() => {
                    setLocationError(null)
                    setGeoStatus(null)
                    setLocation({ address: d.name, lat: d.lat, lng: d.lng })
                  }}
                  className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition ${
                    active
                      ? 'border-accent bg-accent text-white'
                      : 'border-border bg-bg text-ink hover:border-accent'
                  }`}
                >
                  {d.name}
                </button>
              )
            })}
          </div>

          {geoStatus && <p className="mt-2 text-xs text-muted">{geoStatus}</p>}
          {locationError && <p className="mt-2 text-sm font-medium text-red-600">{locationError}</p>}
        </div>
      )}

      <div className="quiz-row" data-cols={currentQuestion.options.length}>
        {currentQuestion.options.map((option) => {
          const isSelected = selectedChoice === option.choice
          const isLongLabel = option.label.length > 24

          return (
            <button
              key={option.choice}
              type="button"
              disabled={isSending}
              onClick={() => handleSelectOption(option)}
              className={`quiz-tile flex cursor-pointer flex-col items-center justify-center gap-[5cqi] rounded-3xl border-2 text-center shadow-sm transition hover:-translate-y-1 hover:border-accent hover:shadow-md disabled:opacity-50 ${
                isSelected ? 'border-accent bg-accent-soft/40' : 'border-border bg-surface'
              }`}
            >
              <span className="quiz-tile-badge flex shrink-0 items-center justify-center rounded-xl bg-accent-soft font-bold text-accent">
                {option.choice}
              </span>
              <span
                className={`font-bold ${
                  isLongLabel ? 'quiz-tile-label--long' : 'quiz-tile-label'
                }`}
              >
                {option.label}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}