import { useState } from 'react'
import { useVoiceControls } from '../utils/voiceBridge'
import { Loader2, Pencil, RefreshCw, RotateCcw, Search, Umbrella, Undo2, X } from 'lucide-react'
import { QUIZ_QUESTIONS, type QuizOption, type QuizQuestion } from '../data/quizQuestions'
import { postJsonToBackend } from '../utils/apiClient'
import { useLanguage } from '../i18n/LanguageContext'
import type { BackendEventItem, PlanSessionData } from '../types/plan'

interface EditAnswersPanelProps {
  session: PlanSessionData
  onSessionChange: (next: PlanSessionData) => void
  currentNumber: number     // która propozycja jest teraz pokazana (od 1)
  total: number             // ile propozycji zwrócił backend
  onShowNext: () => void    // „Inna propozycja” – następne wydarzenie z listy
  transportTag: string      // aktualnie wybrany środek transportu (z przełącznika nad trasą)
}

// Pytania, których nie pokazujemy w edycji:
// 2 = płeć (nie wpływa na wybór), 19 = transport (ma własny przełącznik nad trasą)
const HIDDEN_QUESTION_IDS = [2, 19]

const TEXTS = {
  pl: {
    notQuite: 'Nie do końca to? Zobacz inną propozycję albo zmień swoje wybory.',
    showNext: 'Inna propozycja',
    of: 'z',
    planB: 'Plan B – pada deszcz',
    backToPlanA: 'Wróć do planu A',
    planBActive: 'Plan B: tylko wydarzenia pod dachem, a zamiast spaceru i roweru komunikacja miejska.',
    planBEmpty: 'Nie znalazłem wydarzeń pod dachem dla Twoich wyborów.',
    open: 'Zmień swoje wybory',
    close: 'Zamknij',
    hint: 'Kliknij inną odpowiedź, a potem „Pokaż nowe propozycje”.',
    apply: 'Pokaż nowe propozycje',
    reset: 'Cofnij zmiany',
    sending: 'Szukam wydarzeń...',
    empty: 'Brak wydarzeń dla tych wyborów – zmień coś jeszcze.',
    noTags: 'Wybierz przynajmniej jedną odpowiedź.',
    error: 'Nie udało się pobrać nowych propozycji.',
  },
  uk: {
    notQuite: 'Не зовсім те? Подивись іншу пропозицію або зміни свої відповіді.',
    showNext: 'Інша пропозиція',
    of: 'з',
    planB: 'План Б – йде дощ',
    backToPlanA: 'Повернутися до плану А',
    planBActive: 'План Б: лише події в приміщенні, а замість пішки й велосипеда – громадський транспорт.',
    planBEmpty: 'Не знайшов подій у приміщенні для твоїх відповідей.',
    open: 'Змінити свої відповіді',
    close: 'Закрити',
    hint: 'Обери іншу відповідь, а потім натисни «Показати нові пропозиції».',
    apply: 'Показати нові пропозиції',
    reset: 'Скасувати зміни',
    sending: 'Шукаю події...',
    empty: 'Немає подій для цих відповідей – зміни ще щось.',
    noTags: 'Обери хоча б одну відповідь.',
    error: 'Не вдалося отримати нові пропозиції.',
  },
  en: {
    notQuite: 'Not quite it? See another suggestion or change your answers.',
    showNext: 'Another suggestion',
    of: 'of',
    planB: 'Plan B – it is raining',
    backToPlanA: 'Back to plan A',
    planBActive: 'Plan B: indoor events only, and public transit instead of walking or cycling.',
    planBEmpty: 'No indoor events found for your answers.',
    open: 'Change your answers',
    close: 'Close',
    hint: 'Pick a different answer, then press “Show new suggestions”.',
    apply: 'Show new suggestions',
    reset: 'Undo changes',
    sending: 'Looking for events...',
    empty: 'No events for these answers – change something else.',
    noTags: 'Pick at least one answer.',
    error: 'Could not load new suggestions.',
  },
}


// Wszystkie tagi, które może dać dane pytanie
function questionTags(question: QuizQuestion): string[] {
  const result: string[] = []
  for (const option of question.options) {
    if (option.tag) {
      result.push(option.tag)
    }
  }
  return result
}

function findQuestion(id: number): QuizQuestion | undefined {
  for (const question of QUIZ_QUESTIONS) {
    if (question.id === id) {
      return question
    }
  }
  return undefined
}

// Czy ta odpowiedź jest teraz wybrana?
// Odpowiedź bez tagu (np. „Nie”) jest wybrana, gdy żadna inna odpowiedź z tego pytania nie jest wybrana.
function isSelected(option: QuizOption, question: QuizQuestion, tags: string[]): boolean {
  if (option.tag) {
    return tags.includes(option.tag)
  }
  for (const tag of questionTags(question)) {
    if (tags.includes(tag)) {
      return false
    }
  }
  return true
}

// Pytanie zależne (np. „Ile lat mają dzieci?”) pokazujemy tylko, gdy pasuje odpowiedź na pytanie nadrzędne
function isVisible(question: QuizQuestion, tags: string[]): boolean {
  if (!question.condition) {
    return true
  }
  const parent = findQuestion(question.condition.questionId)
  if (!parent || !isVisible(parent, tags)) {
    return false
  }
  for (const option of parent.options) {
    if (option.choice === question.condition.choice) {
      return isSelected(option, parent, tags)
    }
  }
  return false
}

// Usuwa odpowiedzi na pytania, które po zmianie przestały być widoczne
// (np. zmiana „Z kimś” na „Sam” usuwa odpowiedzi o dzieciach)
function removeHiddenAnswers(tags: string[]): string[] {
  let result = tags
  for (const question of QUIZ_QUESTIONS) {
    if (!isVisible(question, result)) {
      const toRemove = questionTags(question)
      const kept: string[] = []
      for (const tag of result) {
        if (!toRemove.includes(tag)) {
          kept.push(tag)
        }
      }
      result = kept
    }
  }
  return result
}

// Punkt startu w formacie dla /api/recommendations
function buildLocation(session: PlanSessionData) {
  return {
    address: session.startLocation.address || 'Gdańsk',
    lat: session.startLocation.lat ?? 54.372,
    lng: session.startLocation.lng ?? 18.612,
  }
}

// Przy deszczu zamiast spaceru i roweru proponujemy komunikację
function rainyTransport(transportTag: string): string {
  if (transportTag === 'transport_pieszo' || transportTag === 'transport_rower') {
    return 'transport_komunikacja'
  }
  return transportTag
}

// Tagi Planu B: bez „na dworze”, z „w środku” i z transportem na deszcz
function planBTags(tags: string[], transportTag: string): string[] {
  const result: string[] = []
  for (const tag of tags) {
    if (tag === 'outdoor' || tag === 'indoor' || tag.startsWith('transport_')) {
      continue
    }
    result.push(tag)
  }
  result.push('indoor')
  result.push(rainyTransport(transportTag))
  return result
}

function sameTags(a: string[], b: string[]): boolean {
  return [...a].sort().join(',') === [...b].sort().join(',')
}

export function EditAnswersPanel({
  session,
  onSessionChange,
  currentNumber,
  total,
  onShowNext,
  transportTag,
}: EditAnswersPanelProps) {
  const { lang } = useLanguage()
  const texts = TEXTS[lang]
  const savedTags = session.tags || []

  const [isOpen, setIsOpen] = useState(false)
  const [draftTags, setDraftTags] = useState<string[]>(savedTags)
  const [isSending, setIsSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // Sesja sprzed Planu B – żeby dało się wrócić jednym kliknięciem
  const [planASession, setPlanASession] = useState<PlanSessionData | null>(null)
  const [barMessage, setBarMessage] = useState<string | null>(null)

  const openPanel = () => {
    setDraftTags(savedTags)
    setError(null)
    setIsOpen(true)
  }

  const selectOption = (question: QuizQuestion, option: QuizOption) => {
    const toRemove = questionTags(question)
    const next: string[] = []
    for (const tag of draftTags) {
      if (!toRemove.includes(tag)) {
        next.push(tag)
      }
    }
    if (option.tag) {
      next.push(option.tag)
    }
    setDraftTags(removeHiddenAnswers(next))
    setError(null)
  }

  const applyChanges = async () => {
    if (draftTags.length === 0) {
      setError(texts.noTags)
      return
    }

    setIsSending(true)
    setError(null)
    try {
      const events = await postJsonToBackend<BackendEventItem[]>('/api/recommendations', {
        tags: draftTags,
        location: buildLocation(session),
        limit: 5,
      })

      if (events.length === 0) {
        setError(texts.empty)
        return
      }

      onSessionChange({
        ...session,
        events,
        tags: draftTags,
        dayTag: draftTags.includes('jutro') ? 'jutro' : 'dzis',
        transportTag,
      })
      setPlanASession(null)
      setIsOpen(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : texts.error)
    } finally {
      setIsSending(false)
    }
  }

  // Plan B: te same wybory, ale tylko wydarzenia pod dachem i dojazd odporny na deszcz.
  // Użytkownik sam decyduje, czy go włączyć.
  const startPlanB = async () => {
    const newTransport = rainyTransport(transportTag)
    const newTags = planBTags(session.tags || [], transportTag)

    setIsSending(true)
    setBarMessage(null)
    try {
      const found = await postJsonToBackend<BackendEventItem[]>('/api/recommendations', {
        tags: newTags,
        location: buildLocation(session),
        limit: 10,
      })

      // Na wszelki wypadek odrzucamy wydarzenia oznaczone jako „na dworze”
      const indoorOnly: BackendEventItem[] = []
      for (const event of found) {
        if (!(event.Tags || []).includes('outdoor')) {
          indoorOnly.push(event)
        }
      }

      if (indoorOnly.length === 0) {
        setBarMessage(texts.planBEmpty)
        return
      }

      setPlanASession({ ...session, transportTag })
      onSessionChange({
        ...session,
        events: indoorOnly.slice(0, 5),
        tags: newTags,
        transportTag: newTransport,
      })
    } catch (err) {
      setBarMessage(err instanceof Error ? err.message : texts.error)
    } finally {
      setIsSending(false)
    }
  }

  const backToPlanA = () => {
    if (planASession) {
      onSessionChange(planASession)
      setPlanASession(null)
      setBarMessage(null)
    }
  }

  // Sterowanie głosowe: Plan B (deszcz) i powrót do planu A
  useVoiceControls('plan_b', {
    plan_b: async () => {
      if (planASession) return 'Plan B is already active.'
      await startPlanB()
      return 'Plan B requested: indoor events only, and public transit instead of walking or cycling. If no indoor events were found, the screen shows a message and the plan stays unchanged.'
    },
    plan_a: () => {
      if (!planASession) return 'Plan B is not active, nothing to undo.'
      backToPlanA()
      return 'Back to the original plan A.'
    },
  })

  // Zamknięty panel = wyraźny pasek akcji nad propozycją.
  // Tekst dziedziczy kolor z paska (biały, a w ciemnym wysokim kontraście czarny na żółtym).
  if (!isOpen) {
    return (
      <section className="mb-6 rounded-2xl bg-accent p-4 text-white shadow-md sm:p-5">
        <p className="mb-3 text-sm font-bold sm:text-base">
          {planASession ? texts.planBActive : texts.notQuite}
        </p>
        <div className="grid gap-3 sm:grid-cols-3">
          <button
            type="button"
            disabled={total <= 1}
            onClick={onShowNext}
            className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-surface px-4 py-3 text-base font-bold text-accent shadow-sm transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCw className="h-5 w-5" />
            {texts.showNext}
            <span className="text-sm font-semibold">
              ({currentNumber} {texts.of} {total})
            </span>
          </button>
          <button
            type="button"
            onClick={openPanel}
            className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-current px-4 py-3 text-base font-bold transition hover:bg-surface hover:text-accent"
          >
            <Pencil className="h-5 w-5" />
            {texts.open}
          </button>
          {planASession ? (
            <button
              type="button"
              disabled={isSending}
              onClick={backToPlanA}
              className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-current px-4 py-3 text-base font-bold transition hover:bg-surface hover:text-accent disabled:opacity-50"
            >
              <Undo2 className="h-5 w-5" />
              {texts.backToPlanA}
            </button>
          ) : (
            <button
              type="button"
              disabled={isSending}
              onClick={startPlanB}
              className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-current px-4 py-3 text-base font-bold transition hover:bg-surface hover:text-accent disabled:opacity-50"
            >
              {isSending ? <Loader2 className="h-5 w-5 animate-spin" /> : <Umbrella className="h-5 w-5" />}
              {texts.planB}
            </button>
          )}
        </div>
        {barMessage && <p className="mt-3 text-sm font-semibold">{barMessage}</p>}
      </section>
    )
  }

  const visibleQuestions: QuizQuestion[] = []
  for (const question of QUIZ_QUESTIONS) {
    if (HIDDEN_QUESTION_IDS.includes(question.id) || question.requiresLocation) {
      continue
    }
    if (isVisible(question, draftTags)) {
      visibleQuestions.push(question)
    }
  }

  const hasChanges = !sameTags(draftTags, savedTags)

  return (
    <section className="mb-6 rounded-2xl border-2 border-accent bg-surface p-4 shadow-sm sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="inline-flex items-center gap-2 text-base font-bold">
          <Pencil className="h-4 w-4 text-accent" />
          {texts.open}
        </h2>
        <button
          type="button"
          onClick={() => setIsOpen(false)}
          className="inline-flex cursor-pointer items-center gap-1 text-sm font-medium text-muted hover:text-ink"
        >
          <X className="h-4 w-4" />
          {texts.close}
        </button>
      </div>
      <p className="mt-1 text-sm text-muted">{texts.hint}</p>

      <div className="mt-3">
        {visibleQuestions.map((question) => (
          <div key={question.id} className="border-t border-border py-3">
            <p className="mb-2 text-sm font-semibold">
              <span className="mr-2 text-xs font-bold uppercase text-accent">
                {lang === 'uk' ? question.categoryUk : lang === 'en' ? question.categoryEn : question.category}
              </span>
              {lang === 'uk' ? question.questionUk : lang === 'en' ? question.questionEn : question.question}
            </p>
            <div className="flex flex-wrap gap-2">
              {question.options.map((option) => {
                const active = isSelected(option, question, draftTags)
                return (
                  <button
                    key={option.choice}
                    type="button"
                    aria-pressed={active}
                    onClick={() => selectOption(question, option)}
                    className={`cursor-pointer rounded-full border px-3 py-1.5 text-xs font-semibold transition sm:text-sm ${
                      active
                        ? 'border-accent bg-accent text-white'
                        : 'border-border bg-bg text-ink hover:border-accent'
                    }`}
                  >
                    {lang === 'uk' ? option.labelUk : lang === 'en' ? option.labelEn : option.label}
                  </button>
                )
              })}
            </div>
          </div>
        ))}
      </div>

      {error && <p className="mt-2 text-sm font-semibold text-red-600">{error}</p>}

      <div className="sticky bottom-0 -mx-4 mt-3 flex flex-col gap-2 border-t-2 border-accent bg-surface px-4 pt-3 pb-4 sm:-mx-5 sm:flex-row sm:px-5">
        <button
          type="button"
          disabled={!hasChanges || isSending}
          onClick={applyChanges}
          className="inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-accent px-5 py-3 text-base font-bold text-white shadow-md hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isSending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
          {isSending ? texts.sending : texts.apply}
        </button>
        <button
          type="button"
          disabled={!hasChanges || isSending}
          onClick={() => setDraftTags(savedTags)}
          className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-border bg-bg px-5 py-3 text-base font-semibold hover:border-accent disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RotateCcw className="h-4 w-4" />
          {texts.reset}
        </button>
      </div>
    </section>
  )
}
