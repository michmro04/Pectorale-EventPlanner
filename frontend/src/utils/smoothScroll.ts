// Płynne przewijanie sterowane głosem.
// Własna animacja (requestAnimationFrame), bo `behavior: 'smooth'` potrafi skakać,
// np. gdy w systemie wyłączone są animacje.

let animationId: number | null = null
let autoScrollId: number | null = null

const maxScroll = () => Math.max(0, document.documentElement.scrollHeight - window.innerHeight)
const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2)

export function stopScrolling() {
  if (animationId !== null) cancelAnimationFrame(animationId)
  if (autoScrollId !== null) cancelAnimationFrame(autoScrollId)
  animationId = null
  autoScrollId = null
}

/** Płynnie przewija do pozycji `target` w czasie zależnym od odległości (0.6–1.6 s). */
export function smoothScrollTo(target: number) {
  stopScrolling()
  const start = window.scrollY
  const end = Math.min(maxScroll(), Math.max(0, target))
  const distance = end - start
  if (Math.abs(distance) < 2) return
  const duration = Math.min(1600, Math.max(600, Math.abs(distance) * 0.9))
  const t0 = performance.now()

  const frame = (now: number) => {
    const progress = Math.min(1, (now - t0) / duration)
    window.scrollTo(0, start + distance * easeInOut(progress))
    animationId = progress < 1 ? requestAnimationFrame(frame) : null
  }
  animationId = requestAnimationFrame(frame)
}

/** Ciągłe, wolne przewijanie (tryb czytania) aż do końca strony albo `stopScrolling()`. */
export function startAutoScroll(direction: 1 | -1 = 1, pixelsPerSecond = 60) {
  stopScrolling()
  let last = performance.now()
  let position = window.scrollY

  const frame = (now: number) => {
    const dt = (now - last) / 1000
    last = now
    position += direction * pixelsPerSecond * dt
    const clamped = Math.min(maxScroll(), Math.max(0, position))
    window.scrollTo(0, clamped)
    const atEdge = direction > 0 ? clamped >= maxScroll() : clamped <= 0
    autoScrollId = atEdge ? null : requestAnimationFrame(frame)
  }
  autoScrollId = requestAnimationFrame(frame)
}

/** Obsługa akcji głosowych przewijania. Zwraca tekst dla agenta. */
export function voiceScroll(action: string, value?: string): string {
  const max = maxScroll()
  if (max <= 0 && action !== 'scroll_stop') return 'The whole page already fits on screen; nothing to scroll.'

  // value: "little" / "more" zmienia długość kroku
  const v = (value ?? '').toLowerCase()
  const factor = /little|bit|trochę|troche|mało|slight/.test(v) ? 0.35 : /more|dużo|duzo|lot|page/.test(v) ? 0.9 : 0.6
  const step = Math.round(window.innerHeight * factor)

  switch (action) {
    case 'scroll_down':
      smoothScrollTo(window.scrollY + step)
      break
    case 'scroll_up':
      smoothScrollTo(window.scrollY - step)
      break
    case 'scroll_top':
      smoothScrollTo(0)
      return 'Scrolling to the top of the page.'
    case 'scroll_bottom':
      smoothScrollTo(max)
      return 'Scrolling to the bottom of the page.'
    case 'scroll_auto': {
      const speed = /fast|szyb/.test(v) ? 140 : /slow|wolno|wolniej/.test(v) ? 35 : 70
      startAutoScroll(/up|górę|gore/.test(v) ? -1 : 1, speed)
      return 'Slow continuous scrolling started. When the user says stop, call app_action scroll_stop.'
    }
    case 'scroll_stop':
      stopScrolling()
      return 'Scrolling stopped.'
  }
  const after = Math.min(max, Math.max(0, window.scrollY + (action === 'scroll_up' ? -step : step)))
  return `Scrolling. Position after scrolling: about ${Math.round((after / max) * 100)}% of the page.`
}
