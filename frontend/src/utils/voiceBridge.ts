// Most między agentem głosowym a ekranami aplikacji.
// Każdy ekran (formularz, quiz, wyniki) rejestruje tu swoje akcje,
// a narzędzie agenta `app_action` wywołuje je po nazwie.
import { useEffect, useRef } from 'react'

export type VoiceHandler = (value?: string) => string | Promise<string>
export type VoiceHandlers = Record<string, VoiceHandler>

const registry = new Map<string, VoiceHandlers>()

/**
 * Rejestruje akcje ekranu na czas, gdy jest zamontowany.
 * Handlery są czytane z refa, więc zawsze widzą najnowszy stan komponentu.
 */
export function useVoiceControls(scope: string, handlers: VoiceHandlers) {
  const ref = useRef(handlers)
  useEffect(() => {
    ref.current = handlers
  })

  useEffect(() => {
    const proxy: VoiceHandlers = {}
    for (const name of Object.keys(ref.current)) {
      proxy[name] = (value) => ref.current[name](value)
    }
    registry.set(scope, proxy)
    return () => {
      if (registry.get(scope) === proxy) registry.delete(scope)
    }
    // lista akcji jest stała dla danego ekranu
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scope])
}

/** Wywołuje akcję ekranu. Zwraca null, gdy ekran nie jest otwarty albo nie ma takiej akcji. */
export async function callVoiceControl(scope: string, action: string, value?: string): Promise<string | null> {
  const handler = registry.get(scope)?.[action]
  if (!handler) return null
  return handler(value)
}

/** Czeka, aż ekran się zamontuje i zarejestruje (po zmianie ekranu). */
export async function waitForVoiceControls(scope: string, timeoutMs = 2000): Promise<boolean> {
  const start = Date.now()
  while (Date.now() - start < timeoutMs) {
    if (registry.has(scope)) return true
    await new Promise((r) => setTimeout(r, 50))
  }
  return false
}
