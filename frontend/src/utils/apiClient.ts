const API_URL = (import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000').replace(/\/$/, '')

export type RawBackendResponse = Record<string, unknown>

export async function postJsonToBackend(
  endpoint: string,
  payload: unknown,
  timeoutMs = 30000
): Promise<RawBackendResponse> {
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), timeoutMs)

  try {
    const response = await fetch(`${API_URL}${endpoint}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    })

    const text = await response.text()
    let parsed: unknown = null

    if (text) {
      try {
        parsed = JSON.parse(text)
      } catch {
        throw new Error(`Backend zwrócił niepoprawny format (nie-JSON), status ${response.status}`)
      }
    }

    if (!response.ok) {
      const detail =
        parsed && typeof parsed === 'object' && 'detail' in parsed
          ? String((parsed as { detail: unknown }).detail)
          : `Błąd serwera HTTP ${response.status}`
      throw new Error(detail)
    }

    if (!parsed || typeof parsed !== 'object') {
      throw new Error('Backend zwrócił pustą odpowiedź zamiast obiektu JSON.')
    }

    return parsed as RawBackendResponse
  } catch (err) {
    if ((err as Error).name === 'AbortError') {
      throw new Error('Przekroczono czas oczekiwania na odpowiedź backendu (30 s).')
    }
    if (err instanceof TypeError) {
      throw new Error(`Brak połączenia z backendem pod adresem ${API_URL}${endpoint}`)
    }
    throw err
  } finally {
    window.clearTimeout(timer)
  }
}