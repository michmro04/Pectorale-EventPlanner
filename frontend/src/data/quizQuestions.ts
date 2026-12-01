// 1. Zmień pierwszą linijkę pliku na:
export type ChoiceKey = 'A' | 'B' | 'C' | 'D'

export interface QuizOption {
  choice: ChoiceKey
  label: string
  tag: string | null // null = nie dodawaj do tablicy tags
}

export interface QuizCondition {
  questionId: number
  choice: ChoiceKey
}

export interface QuizQuestion {
  id: number
  category: string
  question: string
  options: QuizOption[]
  condition?: QuizCondition
  requiresLocation?: boolean
}

export interface DistrictPreset {
  name: string
  lat: number
  lng: number
}

export const GDANSK_DISTRICTS: DistrictPreset[] = [
  { name: 'Śródmieście', lat: 54.352, lng: 18.6466 },
  { name: 'Wrzeszcz', lat: 54.3801, lng: 18.6064 },
  { name: 'Zaspa', lat: 54.3944, lng: 18.5983 },
  { name: 'Przymorze', lat: 54.4076, lng: 18.5973 },
  { name: 'Oliwa', lat: 54.409, lng: 18.5675 },
  { name: 'Morena', lat: 54.3586, lng: 18.5877 },
  { name: 'Orunia', lat: 54.3245, lng: 18.6365 },
  { name: 'Chełm', lat: 54.3396, lng: 18.6223 },
]

export const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 1,
    category: 'Wiek',
    question: 'Ile masz lat?',
    options: [
      { choice: 'A', label: 'Poniżej 40', tag: 'wiek_ponizej_60' },
      { choice: 'B', label: '40–59', tag: 'wiek_40_plus' },
      { choice: 'C', label: '60 i więcej', tag: 'wiek_60_plus' },
    ],
  },
  {
    id: 2,
    category: 'Płeć',
    question: 'Jaka płeć?',
    options: [
      { choice: 'A', label: 'Kobieta', tag: 'kobieta' },
      { choice: 'B', label: 'Mężczyzna', tag: 'mezczyzna' },
      { choice: 'C', label: 'Inna / wolę nie podawać', tag: null },
    ],
  },
  {
    id: 3,
    category: 'Czas',
    question: 'Ile masz czasu?',
    options: [
      { choice: 'A', label: 'Mniej niż 4 h', tag: 'czas_krotki' },
      { choice: 'B', label: 'Więcej niż 4 h', tag: 'czas_dlugi' },
    ],
  },
  {
    id: 4,
    category: 'Czas',
    question: 'Kiedy wolisz wychodzić?',
    options: [
      { choice: 'A', label: 'Przed południem', tag: 'rano' },
      { choice: 'B', label: 'Po południu / wieczorem', tag: null },
    ],
  },
  {
    id: 5,
    category: 'Czas',
    question: 'Popołudnie czy wieczór?',
    condition: { questionId: 4, choice: 'B' },
    options: [
      { choice: 'A', label: '13:00–17:00', tag: 'popoludnie' },
      { choice: 'B', label: '17:00–21:00', tag: 'wieczor' },
    ],
  },
  {
    id: 6,
    category: 'Czas',
    question: 'Dzisiaj czy jutro?',
    options: [
      { choice: 'A', label: 'Dzisiaj', tag: 'dzis' },
      { choice: 'B', label: 'Jutro', tag: 'jutro' },
    ],
  },
  {
    id: 7,
    category: 'Miejsce',
    question: 'Gdzie wolisz być?',
    options: [
      { choice: 'A', label: 'Na dworze', tag: 'outdoor' },
      { choice: 'B', label: 'W środku', tag: 'indoor' },
    ],
  },
  {
    id: 8,
    category: 'Miejsce',
    question: 'Jak daleko pojedziesz?',
    requiresLocation: true,
    options: [
      { choice: 'A', label: 'Blisko domu', tag: 'blisko' },
      { choice: 'B', label: 'Mogę dojechać dalej', tag: 'cale_miasto' },
    ],
  },
  {
    id: 9,
    category: 'Miejsce',
    question: 'Jak się poruszasz?',
    options: [
      { choice: 'A', label: 'Potrzebuję wygody (mało chodzenia, ławki, winda)', tag: 'dostepnosc' },
      { choice: 'B', label: 'Bez ograniczeń', tag: 'pelna_mobilnosc' },
    ],
  },
  {
    id: 10,
    category: 'Rodzaj',
    question: 'Wolisz…',
    options: [
      { choice: 'A', label: 'Coś spokojnego', tag: 'spokojnie' },
      { choice: 'B', label: 'Coś aktywnego', tag: 'aktywnie' },
    ],
  },
  {
    id: 11,
    category: 'Rodzaj',
    question: 'Wolisz…',
    options: [
      { choice: 'A', label: 'Oglądać / słuchać', tag: 'widz' },
      { choice: 'B', label: 'Brać udział (warsztaty, gry)', tag: 'uczestnik' },
    ],
  },
  {
    id: 12,
    category: 'Budżet',
    question: 'Ile chcesz wydać?',
    options: [
      { choice: 'A', label: 'Za darmo', tag: 'darmowe' },
      { choice: 'B', label: 'Mogę zapłacić', tag: 'platne' },
    ],
  },
  {
    id: 13,
    category: 'Budżet',
    question: 'Jeśli płatne, to ile?',
    condition: { questionId: 12, choice: 'B' },
    options: [
      { choice: 'A', label: 'Do 30 zł', tag: 'tanie' },
      { choice: 'B', label: 'Od 50 zł', tag: 'drogie' },
    ],
  },
  {
    id: 14,
    category: 'Towarzystwo',
    question: 'Z kim idziesz?',
    options: [
      { choice: 'A', label: 'Sam / sama', tag: 'solo' },
      { choice: 'B', label: 'Z kimś', tag: 'grupa' },
    ],
  },
  {
    id: 15,
    category: 'Towarzystwo',
    question: 'Idziesz z dziećmi?',
    options: [
      { choice: 'A', label: 'Tak', tag: 'z_dziecmi' },
      { choice: 'B', label: 'Nie', tag: 'bez_dzieci' },
    ],
  },
  {
    id: 16,
    category: 'Towarzystwo',
    question: 'Ile lat mają dzieci?',
    condition: { questionId: 15, choice: 'A' },
    options: [
      { choice: 'A', label: 'Do 6 lat', tag: 'dzieci_male' },
      { choice: 'B', label: 'Powyżej 6 lat', tag: 'dzieci_starsze' },
    ],
  },
  {
    id: 17,
    category: 'Towarzystwo',
    question: 'Potrzebujesz miejsca na wózek?',
    condition: { questionId: 15, choice: 'A' },
    options: [
      { choice: 'A', label: 'Tak', tag: 'wozek' },
      { choice: 'B', label: 'Nie', tag: null },
    ],
  },
  {
    id: 18,
    category: 'Język',
    question: 'W jakim języku wolisz wydarzenia?',
    options: [
      { choice: 'A', label: 'Po polsku', tag: 'jezyk_pl' },
      { choice: 'B', label: 'W innym języku (EN / UA)', tag: 'jezyk_obcy' },
    ],
  },
  {
    id: 19,
    category: 'Transport',
    question: 'Czym chcesz się poruszać?',
    options: [
      { choice: 'A', label: 'Auto', tag: 'transport_auto' },
      { choice: 'B', label: 'Komunikacja miejska', tag: 'transport_komunikacja' },
      { choice: 'C', label: 'Rower', tag: 'transport_rower' },
      { choice: 'D', label: 'Pieszo', tag: 'transport_pieszo' },
    ],
  },
]