import { useState } from 'react'
import { ArrowLeft, Loader2 } from 'lucide-react'
import {
  QUIZ_QUESTIONS,
  type ChoiceKey,
  type QuizOption,
  type QuizQuestion,
} from '../data/quizQuestions'
import { AddressPicker, type UserLocation } from './AddressPicker'
import { postJsonToBackend } from '../utils/apiClient'
import type { BackendEventItem, PlanSessionData } from '../types/plan'
import { useLanguage } from '../i18n/LanguageContext'

export type { UserLocation }

interface AnswerRecord {
  choice: ChoiceKey
  tag: string | null
}

interface DiscoveryQuizProps {
  onBackToStart: () => void
  onComplete: (sessionData: PlanSessionData) => void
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
  const { lang, t } = useLanguage()
  const [step, setStep] = useState(0)
  const [answers, setAnswers] = useState<Record<number, AnswerRecord>>({})
  const [location, setLocation] = useState<UserLocation>({ address: '', lat: null, lng: null })
  const [locationError, setLocationError] = useState<string | null>(null)
  const [isSending, setIsSending] = useState(false)
  const [apiError, setApiError] = useState<string | null>(null)

  const visibleQuestions = getVisibleQuestions(answers)
  const currentQuestion = visibleQuestions[step]
  const totalSteps = visibleQuestions.length

  const handleSelectOption = async (option: QuizOption) => {
    if (currentQuestion.requiresLocation && !location.address.trim() && location.lat === null) {
      setLocationError(t.locationRequiredQuiz)
      return
    }
    setLocationError(null)
    setApiError(null)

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
      .filter((tag): tag is string => Boolean(tag))

    const payload = {
      mode: 'quiz',
      location: {
        address: location.address || 'Gdańsk',
        lat: location.lat ?? 54.372,
        lng: location.lng ?? 18.612,
      },
      tags,
      limit: 5,
      answers: updatedAnswers,
    }

    setIsSending(true)
    console.log('Wysyłam JSON z quizu na /api/recommendations:', payload)

    try {
      const responseData = await postJsonToBackend<BackendEventItem[]>(
        '/api/recommendations',
        payload
      )
      console.log('Odebrano odpowiedź z backendu:', responseData)
      const transportTag =
        tags.find((tag) => tag.startsWith('transport_')) || 'transport_komunikacja'

      onComplete({
        events: responseData,
        startLocation: payload.location,
        transportTag,
        startTime: '12:00',
        dayTag: tags.includes('jutro') ? 'jutro' : 'dzis',
        tags,
      })
    } catch (err) {
      const msg = err instanceof Error ? err.message : t.backendErrorFallback
      setApiError(msg)
    } finally {
      setIsSending(false)
    }
  }

  const handleBack = () => {
    setLocationError(null)
    setApiError(null)
    if (step === 0) {
      onBackToStart()
    } else {
      setStep((prev) => prev - 1)
    }
  }

  const selectedChoice = answers[currentQuestion.id]?.choice
  const questionCategory =
    lang === 'uk'
      ? currentQuestion.categoryUk
      : lang === 'en'
        ? currentQuestion.categoryEn
        : currentQuestion.category
  const questionTitle =
    lang === 'uk'
      ? currentQuestion.questionUk
      : lang === 'en'
        ? currentQuestion.questionEn
        : currentQuestion.question

  return (
    <div className="flex min-h-screen w-full flex-col justify-center px-4 py-10 sm:px-8 lg:px-12">
      <div className="mb-6 flex w-full items-center justify-between">
        <button
          type="button"
          onClick={handleBack}
          disabled={isSending}
          className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-muted hover:text-ink disabled:opacity-50"
        >
          <ArrowLeft className="h-4 w-4" />
          {step === 0 ? t.backToChoice : t.prevQuestion}
        </button>

        <div className="flex items-center gap-3">
          <span className="rounded-full bg-accent-soft px-3 py-1 text-xs font-semibold uppercase tracking-wide text-accent">
            {questionCategory}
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

      <h2 className="mb-6 text-2xl font-bold sm:text-4xl">{questionTitle}</h2>

      {currentQuestion.requiresLocation && (
        <AddressPicker
          value={location}
          error={locationError}
          onChange={(nextLoc) => {
            setLocationError(null)
            setLocation(nextLoc)
          }}
        />
      )}

      <div className="quiz-row" data-cols={currentQuestion.options.length}>
        {currentQuestion.options.map((option) => {
          const isSelected = selectedChoice === option.choice
          const label =
            lang === 'uk'
              ? option.labelUk
              : lang === 'en'
                ? option.labelEn
                : option.label
          const isLongLabel = label.length > 24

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
                {label}
              </span>
            </button>
          )
        })}
      </div>

      {isSending && (
        <div className="mt-6 flex items-center justify-center gap-2 text-sm font-semibold text-accent">
          <Loader2 className="h-5 w-5 animate-spin" />
          {t.sendingQuiz}
        </div>
      )}

      {apiError && (
        <div className="mt-6 rounded-2xl border-2 border-red-500/60 bg-red-500/10 p-4 text-sm font-medium text-red-600 dark:text-red-300">
          {apiError}
        </div>
      )}
    </div>
  )
}