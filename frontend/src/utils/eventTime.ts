// Godzina wydarzenia ze scrapera ("Godz. 18:00", "Godz. 18.00", "Godz. 09:00, 11:00, 17:00")
// -> "18:00" (pierwsza znaleziona godzina) albo null, gdy jej brak
export function parseEventHour(hour: string | null | undefined): string | null {
  if (!hour) return null

  const match = hour.match(/(\d{1,2})[:.](\d{2})/)
  if (!match) return null

  const hours = Number(match[1])
  const minutes = Number(match[2])
  if (hours > 23 || minutes > 59) return null

  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`
}

function pad(value: number): string {
  return String(value).padStart(2, '0')
}

// Czas lokalny bez strefy, np. "2026-12-01T17:50" – backend traktuje go jako czas polski
function toLocalIso(date: Date): string {
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
    `T${pad(date.getHours())}:${pad(date.getMinutes())}`
  )
}

// Godzina, na którą trzeba dotrzeć: start wydarzenia minus zapas (domyślnie 10 min).
// null = godzina nieznana albo już minęła -> trasa liczona "na teraz".
export function buildArrivalTime(
  eventHour: string | null,
  dayTag?: string,
  bufferMin = 10
): string | null {
  if (!eventHour) return null

  const [hours, minutes] = eventHour.split(':').map(Number)
  const target = new Date()
  if (dayTag === 'jutro') {
    target.setDate(target.getDate() + 1)
  }
  // setHours sam przenosi ujemne minuty na poprzednią godzinę (np. 18:05 - 10 min = 17:55)
  target.setHours(hours, minutes - bufferMin, 0, 0)

  if (target.getTime() <= Date.now()) return null
  return toLocalIso(target)
}

// Godzina wyjścia wybrana przez użytkownika ("11:00") -> czas lokalny na dziś/jutro.
// null = brak godziny albo już minęła -> trasa liczona "na teraz".
export function buildDepartureTime(startTime: string | null | undefined, dayTag?: string): string | null {
  const parsed = parseEventHour(startTime)
  if (!parsed) return null

  const [hours, minutes] = parsed.split(':').map(Number)
  const target = new Date()
  if (dayTag === 'jutro') {
    target.setDate(target.getDate() + 1)
  }
  target.setHours(hours, minutes, 0, 0)

  if (target.getTime() <= Date.now()) return null
  return toLocalIso(target)
}
