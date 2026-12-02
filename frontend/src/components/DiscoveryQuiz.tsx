import { useState } from 'react'
import { ArrowLeft, Loader2 } from 'lucide-react'
import {
  QUIZ_QUESTIONS,
  type ChoiceKey,
  type QuizOption,
  type QuizQuestion,
} from '../data/quizQuestions'
import { AddressPicker, type UserLocation } from './AddressPicker'
import { geocodeAddress, postJsonToBackend } from '../utils/apiClient'
import { useVoiceControls } from '../utils/voiceBridge'
import type { BackendEventItem, PlanSessionData } from '../types/plan'
import { useLanguage } from '../i18n/LanguageContext'
import { useSenior } from '../i18n/SeniorContext'
import { NeptuneTridentIcon } from './GdanskMotifs'

export type { UserLocation }

interface AnswerRecord {
  choice: ChoiceKey
  tag: string | null
}

interface DiscoveryQuizProps {
  onBackToStart: () => void
  onComplete: (sessionData: PlanSessionData) => void
}

function getVisibleQuestions(answers: Record<number, AnswerRecord>, isSenior: boolean): QuizQuestion[] {
  return QUIZ_QUESTIONS.filter((q) => {
    // Senior: pytanie o wiek pomijamy (id 1), tag wiek_60_plus dodajemy sami
    if (isSenior && q.id === 1) return false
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
  const { isSenior } = useSenior()
  const [step, setStep] = useState(0)
  const [answers, setAnswers] = useState<Record<number, AnswerRecord>>({})
  const [location, setLocation] = useState<UserLocation>({ address: '', lat: null, lng: null })
  const [locationError, setLocationError] = useState<string | null>(null)
  const [isSending, setIsSending] = useState(false)
  const [apiError, setApiError] = useState<string | null>(null)

  const visibleQuestions = getVisibleQuestions(answers, isSenior)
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

    const nextVisible = getVisibleQuestions(updatedAnswers, isSenior)
    const currentIndex = nextVisible.findIndex((q) => q.id === currentQuestion.id)

    if (currentIndex < nextVisible.length - 1) {
      setStep(currentIndex + 1)
      return
    }

    const tags = nextVisible
      .map((q) => updatedAnswers[q.id]?.tag)
      .filter((tag): tag is string => Boolean(tag))
    if (isSenior) {
      tags.push('wiek_60_plus')
    }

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

  // Sterowanie głosowe: agent czyta pytanie i zaznacza odpowiedź na żywo
  const describeQuestion = (question: QuizQuestion, stepIndex: number, total: number) => {
    const title = lang === 'uk' ? question.questionUk : lang === 'en' ? question.questionEn : question.question
    const options = question.options
      .map((o) => `${o.choice}) ${lang === 'uk' ? o.labelUk : lang === 'en' ? o.labelEn : o.label}`)
      .join(', ')
    const needsLocation =
      question.requiresLocation && !location.address.trim() && location.lat === null
        ? ' This question needs the starting address first: call app_action quiz_location with the address before answering.'
        : ''
    return `Quiz question ${stepIndex + 1} of ${total}: "${title}" Options: ${options}.${needsLocation} Ask the user, then call app_action quiz_answer with the letter.`
  }
  useVoiceControls('quiz', {
    get_state: () => describeQuestion(currentQuestion, step, totalSteps),
    answer: async (value) => {
      const choice = String(value ?? '').trim().toUpperCase()
      const option = currentQuestion.options.find((o) => o.choice === choice)
      if (!option) {
        return `Invalid choice "${value}". ${describeQuestion(currentQuestion, step, totalSteps)}`
      }
      if (currentQuestion.requiresLocation && !location.address.trim() && location.lat === null) {
        return 'The starting address is missing. Ask the user where they start and call app_action quiz_location first.'
      }
      // Następne pytanie liczymy tak samo jak handleSelectOption
      const updated = pruneAnswers({ ...answers, [currentQuestion.id]: { choice: option.choice, tag: option.tag } })
      const nextVisible = getVisibleQuestions(updated, isSenior)
      const idx = nextVisible.findIndex((q) => q.id === currentQuestion.id)
      await handleSelectOption(option)
      if (idx < nextVisible.length - 1) {
        return `Saved ${choice}. ${describeQuestion(nextVisible[idx + 1], idx + 1, nextVisible.length)}`
      }
      return 'That was the last question. The quiz was submitted and the day plan is shown on screen (or an error is shown). Tell the user.'
    },
    back: () => {
      if (step === 0) return 'This is the first question; going back would leave the quiz. Use app_action go_home for that.'
      const prev = step - 1
      setStep(prev)
      return `Went back. ${describeQuestion(visibleQuestions[prev], prev, totalSteps)}`
    },
    set_location: async (value) => {
      if (!value?.trim()) return 'Address is empty.'
      const place = await geocodeAddress(value)
      setLocationError(null)
      setLocation(place)
      return `Starting address set to "${place.address}". Now ask the current question and answer it.`
    },
  })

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
    <div className="mx-auto flex min-h-[calc(100vh-3.5rem)] w-full max-w-4xl flex-col justify-center px-4 py-8 sm:px-6">
      {/* Górny pasek nawigacji i postępu */}
      <div className="gdansk-panel mb-5 rounded-2xl p-5 sm:p-6">
        <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleBack}
            disabled={isSending}
            className="btn-gdansk-secondary px-4 py-2 text-sm"
          >
            <ArrowLeft className="h-4 w-4 text-accent" />
            {step === 0 ? t.backToChoice : t.prevQuestion}
          </button>

          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--theme-gold)] bg-accent-soft px-3.5 py-1 text-xs font-bold uppercase tracking-wide text-accent sm:text-sm">
              <NeptuneTridentIcon className="h-4 w-4" />
              {questionCategory}
            </span>
            <span className="rounded-lg border border-border bg-bg px-3 py-1 text-xs font-bold text-ink sm:text-sm">
              {step + 1} / {totalSteps}
            </span>
          </div>
        </div>

        <div className="h-2.5 w-full overflow-hidden rounded-full bg-bg">
          <div
            className="h-full rounded-full bg-accent transition-all duration-300"
            style={{ width: `${((step + 1) / totalSteps) * 100}%` }}
          />
        </div>
      </div>

      {/* Panel z pytaniem */}
      <div className="gdansk-panel mb-6 rounded-2xl px-6 py-5 sm:px-8 sm:py-6">
        <h2 className="text-2xl font-extrabold sm:text-3xl">{questionTitle}</h2>
      </div>
      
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

      {/* Kompaktowe kafelki wyboru */}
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
              className={`quiz-tile flex cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border-2 text-center transition duration-150 hover:-translate-y-1 hover:border-accent disabled:opacity-50 ${
                isSelected
                  ? 'border-accent bg-accent-soft/80'
                  : 'border-border'
              }`}
            >
              <span className="quiz-tile-badge flex shrink-0 items-center justify-center rounded-lg bg-accent-soft font-extrabold text-accent">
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
        <div className="gdansk-panel mt-5 flex items-center justify-center gap-2 rounded-2xl p-4 text-sm font-bold text-accent">
          <Loader2 className="h-5 w-5 animate-spin" />
          {t.sendingQuiz}
        </div>
      )}

      {apiError && (
        <div className="gdansk-panel mt-5 rounded-2xl border-red-600 p-4 text-sm font-semibold text-red-700 dark:text-red-300">
          {apiError}
        </div>
      )}
    </div>
  )
}