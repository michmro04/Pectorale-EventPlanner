import { useEffect, useState } from 'react'
import { useSenior } from '../i18n/SeniorContext'

interface ClickPoint {
  id: number
  x: number
  y: number
}

// Tryb seniora: rozszerzające się kółko w miejscu kliknięcia (mysz i dotyk)
export function SeniorClickMarker() {
  const { isSenior } = useSenior()
  const [clicks, setClicks] = useState<ClickPoint[]>([])

  useEffect(() => {
    if (!isSenior) return

    let nextId = 0
    const handlePointerDown = (event: PointerEvent) => {
      const id = nextId
      nextId = nextId + 1
      setClicks((prev) => [...prev, { id, x: event.clientX, y: event.clientY }])

      // Po zakończeniu animacji usuwamy kółko z listy
      window.setTimeout(() => {
        setClicks((prev) => prev.filter((click) => click.id !== id))
      }, 700)
    }

    document.addEventListener('pointerdown', handlePointerDown)
    return () => document.removeEventListener('pointerdown', handlePointerDown)
  }, [isSenior])

  if (!isSenior) return null

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[9999]">
      {clicks.map((click) => (
        <span
          key={click.id}
          className="senior-click"
          style={{ left: click.x, top: click.y }}
        />
      ))}
    </div>
  )
}
