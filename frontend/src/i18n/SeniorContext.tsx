import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'

interface SeniorContextValue {
  isSenior: boolean
  setSenior: (value: boolean) => void
}

const STORAGE_KEY = 'gdansk_senior_mode'

const SeniorContext = createContext<SeniorContextValue>({
  isSenior: false,
  setSenior: () => {},
})

function loadInitial(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'true'
  } catch {
    return false
  }
}

// Tryb seniora: stan w localStorage + atrybut data-senior na <html> (wygląd robi CSS)
export function SeniorProvider({ children }: { children: ReactNode }) {
  const [isSenior, setSenior] = useState<boolean>(loadInitial)

  useEffect(() => {
    document.documentElement.setAttribute('data-senior', isSenior ? 'true' : 'false')
    try {
      localStorage.setItem(STORAGE_KEY, String(isSenior))
    } catch {
      // ignoruj błędy zapisu
    }
  }, [isSenior])

  return (
    <SeniorContext.Provider value={{ isSenior, setSenior }}>
      {children}
    </SeniorContext.Provider>
  )
}

export function useSenior(): SeniorContextValue {
  return useContext(SeniorContext)
}
