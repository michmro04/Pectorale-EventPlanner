import { useEffect, useRef, useState } from 'react'
import { Loader2, Mic, PhoneOff } from 'lucide-react'
import {
  ConversationProvider,
  useConversation,
  useConversationClientTool,
} from '@elevenlabs/react'
import { API_URL } from '../utils/apiClient'
import { stopScrolling } from '../utils/smoothScroll'
import { useLanguage, type Lang } from '../i18n/LanguageContext'

/** Parametry narzędzia `set_preferences` – nazwy jak w dashboardzie ElevenLabs. */
export interface VoicePreferences {
  day?: string
  start_time?: string
  end_time?: string
  address?: string
  budget_pln?: number
  transport?: string
  environment?: string
  interests?: string
  extras?: string
  keyword?: string
}

interface VoiceAssistantProps {
  /** Wywoływane przez agenta po każdej odpowiedzi użytkownika. Zwraca tekst dla agenta. */
  onSetPreferences?: (prefs: VoicePreferences) => string | Promise<string>
  /** Wywoływane, gdy użytkownik potwierdzi podsumowanie. Zwraca tekst dla agenta. */
  onSubmit?: () => string | Promise<string>
  /** Wywoływane przy starcie nowej rozmowy (np. reset zebranych preferencji). */
  onStart?: () => void
  /** Opis aktualnego ekranu/planu – trafia do agenta jako {{app_context}}. */
  getAppContext?: () => string
  /** Sterowanie aplikacją: nawigacja, quiz, formularz, wyniki. Zwraca tekst dla agenta. */
  onAppAction?: (action: string, value?: string) => Promise<string>
}

// Język przekazywany agentowi jako {{lang}} w system prompcie
const LANG_NAMES: Record<Lang, string> = { pl: 'Polish', en: 'English', uk: 'Ukrainian' }

const LABELS: Record<Lang, { start: string; stop: string; connecting: string; speaking: string; listening: string; micError: string }> = {
  pl: { start: 'Ustaw preferencje głosowo', stop: 'Zakończ rozmowę', connecting: 'Łączę…', speaking: 'Asystent mówi…', listening: 'Słucham…', micError: 'Brak dostępu do mikrofonu.' },
  en: { start: 'Set preferences by voice', stop: 'End conversation', connecting: 'Connecting…', speaking: 'Assistant is speaking…', listening: 'Listening…', micError: 'Microphone access denied.' },
  uk: { start: 'Налаштувати голосом', stop: 'Завершити розмову', connecting: 'Зʼєднання…', speaking: 'Асистент говорить…', listening: 'Слухаю…', micError: 'Немає доступу до мікрофона.' },
}

function VoiceAssistantInner({ onSetPreferences, onSubmit, onStart, getAppContext, onAppAction }: VoiceAssistantProps) {
  const { lang } = useLanguage()
  const labels = LABELS[lang]
  const [error, setError] = useState<string | null>(null)

  // Zakończenie rozmowy na prośbę użytkownika: czekamy, aż agent dokończy pożegnanie
  const endRequestedRef = useRef(false)
  const endTimerRef = useRef<number | null>(null)
  const goodbyeStartedRef = useRef(false)
  const clearEndRequest = () => {
    endRequestedRef.current = false
    goodbyeStartedRef.current = false
    if (endTimerRef.current !== null) window.clearTimeout(endTimerRef.current)
    endTimerRef.current = null
  }

  const conversation = useConversation({
    onConnect: () => console.log('[voice] połączono'),
    onDisconnect: (details) => {
      console.log('[voice] rozłączono, powód:', details)
      clearEndRequest()
      stopScrolling()
    },
    onStatusChange: (s) => console.log('[voice] status:', s),
    onModeChange: (m) => {
      console.log('[voice] tryb:', m)
      // Agent skończył mówić pożegnanie -> rozłączamy (mikrofon przestaje słuchać)
      if (endRequestedRef.current && m.mode === 'speaking') goodbyeStartedRef.current = true
      if (endRequestedRef.current && goodbyeStartedRef.current && m.mode === 'listening') {
        clearEndRequest()
        conversationRef.current?.endSession()
      }
    },
    onError: (message) => {
      console.error('[voice] błąd:', message)
      setError(String(message))
    },
    onMessage: (msg) => console.log('[voice] wiadomość:', msg),
  })
  const conversationRef = useRef(conversation)
  useEffect(() => {
    conversationRef.current = conversation
  })

  const requestEnd = () => {
    endRequestedRef.current = true
    goodbyeStartedRef.current = false
    // Zabezpieczenie: gdyby agent nic nie powiedział, rozłącz po 8 s
    if (endTimerRef.current !== null) window.clearTimeout(endTimerRef.current)
    endTimerRef.current = window.setTimeout(() => {
      if (endRequestedRef.current) {
        clearEndRequest()
        conversationRef.current?.endSession()
      }
    }, 8000)
    return 'The conversation will end right after your next sentence. Say a short goodbye now (one sentence), in the user language.'
  }

  useConversationClientTool('end_conversation', () => {
    console.log('[voice] end_conversation')
    return requestEnd()
  })

  // Narzędzia klienckie – nazwy muszą być identyczne jak w dashboardzie.
  // Hook zawsze używa najnowszych propsów, więc stan formularza nie będzie nieaktualny.
  // Obsługuje oba formaty parametrów:
  //  - {field: "start_time", value: "16:00"}  (jedno pole na wywołanie – zalecane)
  //  - {start_time: "16:00", end_time: "18:00"} (wiele pól naraz)
  const handleSet = async (toolName: string, params: Record<string, unknown>) => {
    console.log(`[voice] ${toolName}`, JSON.stringify(params))
    let prefs: VoicePreferences
    if (params && 'field' in params) {
      const field = String(params.field ?? '').trim()
      if (!field || params.value === undefined || params.value === '') {
        return 'ERROR: both field and value are required. Nothing was saved.'
      }
      prefs = { [field]: params.value } as VoicePreferences
    } else {
      prefs = (params ?? {}) as VoicePreferences
    }
    if (Object.keys(prefs).length === 0) {
      return 'ERROR: no parameters were passed, nothing was saved. Pass field and value.'
    }
    return onSetPreferences ? await onSetPreferences(prefs) : 'ok'
  }

  useConversationClientTool('set_preferences', (params: Record<string, unknown>) =>
    handleSet('set_preferences', params)
  )
  useConversationClientTool('set_preference', (params: Record<string, unknown>) =>
    handleSet('set_preference', params)
  )

  useConversationClientTool('app_action', async (params: { action?: string; value?: unknown }) => {
    console.log('[voice] app_action', JSON.stringify(params))
    const action = String(params?.action ?? '').trim()
    if (!action) return 'ERROR: action is required.'
    if (action === 'end_conversation') return requestEnd()
    const value = params?.value === undefined || params.value === null ? undefined : String(params.value)
    try {
      const reply = onAppAction ? await onAppAction(action, value) : 'ok'
      console.log('[voice] app_action ->', reply)
      return reply
    } catch (err) {
      return `ERROR: ${err instanceof Error ? err.message : String(err)}`
    }
  })

  useConversationClientTool('submit_preferences', async () => {
    console.log('[voice] submit_preferences')
    return onSubmit ? await onSubmit() : 'submitted'
  })

  const start = async () => {
    setError(null)
    try {
      // Tylko prośba o zgodę – od razu zwalniamy mikrofon, żeby SDK mogło go przejąć
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      stream.getTracks().forEach((track) => track.stop())
    } catch {
      setError(labels.micError)
      return
    }
    try {
      const res = await fetch(`${API_URL}/api/voice/signed-url`)
      const body = await res.json()
      if (!res.ok) throw new Error(body?.detail ?? `HTTP ${res.status}`)
      onStart?.()
      conversation.startSession({
        signedUrl: body.signed_url,
        dynamicVariables: { lang: LANG_NAMES[lang], app_context: getAppContext?.() ?? '' },
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    }
  }

  const { status, isSpeaking } = conversation
  const connected = status === 'connected'
  const connecting = status === 'connecting'

  return (
    // Pływający przycisk w prawym dolnym rogu – widoczny na każdym ekranie
    <div className="fixed right-4 bottom-4 z-[1000] flex max-w-[calc(100vw-2rem)] flex-col items-end gap-2 sm:right-6 sm:bottom-6">
      {error && (
        <p className="max-w-xs rounded-xl border-2 border-red-500/60 bg-surface p-3 text-sm font-medium text-red-600 shadow-md dark:text-red-300">
          {error}
        </p>
      )}
      <div className="flex flex-wrap items-center justify-end gap-3 rounded-2xl border-2 border-border bg-surface p-2 shadow-lg">
        {connected ? (
          <button
            type="button"
            onClick={() => conversation.endSession()}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-bold text-white transition hover:opacity-90"
          >
            <PhoneOff className="h-4 w-4" />
            {labels.stop}
          </button>
        ) : (
          <button
            type="button"
            onClick={start}
            disabled={connecting}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-bold text-white transition hover:opacity-90 disabled:opacity-50"
          >
            {connecting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mic className="h-4 w-4" />}
            {connecting ? labels.connecting : labels.start}
          </button>
        )}

        {connected && (
          <span className="order-first flex items-center gap-2 pl-2 text-sm font-semibold text-accent">
            <span className={`h-2.5 w-2.5 rounded-full ${isSpeaking ? 'animate-pulse bg-accent' : 'bg-green-500'}`} />
            {isSpeaking ? labels.speaking : labels.listening}
          </span>
        )}
      </div>
    </div>
  )
}

export function VoiceAssistant(props: VoiceAssistantProps) {
  return (
    <ConversationProvider>
      <VoiceAssistantInner {...props} />
    </ConversationProvider>
  )
}
