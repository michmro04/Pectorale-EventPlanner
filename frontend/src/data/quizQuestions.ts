export type ChoiceKey = 'A' | 'B' | 'C' | 'D'

export interface QuizOption {
  choice: ChoiceKey
  label: string
  labelEn: string
  tag: string | null
}

export interface QuizCondition {
  questionId: number
  choice: ChoiceKey
}

export interface QuizQuestion {
  id: number
  category: string
  categoryEn: string
  question: string
  questionEn: string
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
    categoryEn: 'Age',
    question: 'Ile masz lat?',
    questionEn: 'How old are you?',
    options: [
      { choice: 'A', label: 'Poniżej 40', labelEn: 'Under 40', tag: 'wiek_ponizej_60' },
      { choice: 'B', label: '40–59', labelEn: '40–59', tag: 'wiek_40_plus' },
      { choice: 'C', label: '60 i więcej', labelEn: '60 and over', tag: 'wiek_60_plus' },
    ],
  },
  {
    id: 2,
    category: 'Płeć',
    categoryEn: 'Gender',
    question: 'Jaka płeć?',
    questionEn: 'What is your gender?',
    options: [
      { choice: 'A', label: 'Kobieta', labelEn: 'Female', tag: 'kobieta' },
      { choice: 'B', label: 'Mężczyzna', labelEn: 'Male', tag: 'mezczyzna' },
      { choice: 'C', label: 'Inna / wolę nie podawać', labelEn: 'Other / prefer not to say', tag: null },
    ],
  },
  {
    id: 3,
    category: 'Czas',
    categoryEn: 'Time',
    question: 'Ile masz czasu?',
    questionEn: 'How much time do you have?',
    options: [
      { choice: 'A', label: 'Mniej niż 4 h', labelEn: 'Less than 4 hrs', tag: 'czas_krotki' },
      { choice: 'B', label: 'Więcej niż 4 h', labelEn: 'More than 4 hrs', tag: 'czas_dlugi' },
    ],
  },
  {
    id: 4,
    category: 'Czas',
    categoryEn: 'Time',
    question: 'Kiedy wolisz wychodzić?',
    questionEn: 'When do you prefer going out?',
    options: [
      { choice: 'A', label: 'Przed południem', labelEn: 'In the morning', tag: 'rano' },
      { choice: 'B', label: 'Po południu / wieczorem', labelEn: 'Afternoon / evening', tag: null },
    ],
  },
  {
    id: 5,
    category: 'Czas',
    categoryEn: 'Time',
    question: 'Popołudnie czy wieczór?',
    questionEn: 'Afternoon or evening?',
    condition: { questionId: 4, choice: 'B' },
    options: [
      { choice: 'A', label: '13:00–17:00', labelEn: '1:00 PM – 5:00 PM', tag: 'popoludnie' },
      { choice: 'B', label: '17:00–21:00', labelEn: '5:00 PM – 9:00 PM', tag: 'wieczor' },
    ],
  },
  {
    id: 6,
    category: 'Czas',
    categoryEn: 'Time',
    question: 'Dzisiaj czy jutro?',
    questionEn: 'Today or tomorrow?',
    options: [
      { choice: 'A', label: 'Dzisiaj', labelEn: 'Today', tag: 'dzis' },
      { choice: 'B', label: 'Jutro', labelEn: 'Tomorrow', tag: 'jutro' },
    ],
  },
  {
    id: 7,
    category: 'Miejsce',
    categoryEn: 'Place',
    question: 'Gdzie wolisz być?',
    questionEn: 'Where do you prefer to be?',
    options: [
      { choice: 'A', label: 'Na dworze', labelEn: 'Outdoors', tag: 'outdoor' },
      { choice: 'B', label: 'W środku', labelEn: 'Indoors', tag: 'indoor' },
    ],
  },
  {
    id: 8,
    category: 'Miejsce',
    categoryEn: 'Place',
    question: 'Jak daleko pojedziesz?',
    questionEn: 'How far are you willing to travel?',
    requiresLocation: true,
    options: [
      { choice: 'A', label: 'Blisko domu', labelEn: 'Close to home', tag: 'blisko' },
      { choice: 'B', label: 'Mogę dojechać dalej', labelEn: 'Across the city', tag: 'cale_miasto' },
    ],
  },
  {
    id: 19,
    category: 'Transport',
    categoryEn: 'Transport',
    question: 'Czym chcesz się poruszać?',
    questionEn: 'How do you want to get around?',
    options: [
      { choice: 'A', label: 'Auto', labelEn: 'Car', tag: 'transport_auto' },
      { choice: 'B', label: 'Komunikacja miejska', labelEn: 'Public transit', tag: 'transport_komunikacja' },
      { choice: 'C', label: 'Rower', labelEn: 'Bike', tag: 'transport_rower' },
      { choice: 'D', label: 'Pieszo', labelEn: 'On foot', tag: 'transport_pieszo' },
    ],
  },
  {
    id: 9,
    category: 'Miejsce',
    categoryEn: 'Place',
    question: 'Jak się poruszasz?',
    questionEn: 'What are your mobility needs?',
    options: [
      {
        choice: 'A',
        label: 'Potrzebuję wygody (mało chodzenia, ławki, winda)',
        labelEn: 'Step-free & comfort (little walking, benches, elevator)',
        tag: 'dostepnosc',
      },
      { choice: 'B', label: 'Bez ograniczeń', labelEn: 'No limitations', tag: 'pelna_mobilnosc' },
    ],
  },
  {
    id: 10,
    category: 'Rodzaj',
    categoryEn: 'Activity type',
    question: 'Wolisz…',
    questionEn: 'Do you prefer…',
    options: [
      { choice: 'A', label: 'Coś spokojnego', labelEn: 'Something calm', tag: 'spokojnie' },
      { choice: 'B', label: 'Coś aktywnego', labelEn: 'Something active', tag: 'aktywnie' },
    ],
  },
  {
    id: 11,
    category: 'Rodzaj',
    categoryEn: 'Activity type',
    question: 'Wolisz…',
    questionEn: 'Do you prefer…',
    options: [
      { choice: 'A', label: 'Oglądać / słuchać', labelEn: 'Watching / listening', tag: 'widz' },
      { choice: 'B', label: 'Brać udział (warsztaty, gry)', labelEn: 'Participating (workshops, games)', tag: 'uczestnik' },
    ],
  },
  {
    id: 12,
    category: 'Budżet',
    categoryEn: 'Budget',
    question: 'Ile chcesz wydać?',
    questionEn: 'How much do you want to spend?',
    options: [
      { choice: 'A', label: 'Za darmo', labelEn: 'Free', tag: 'darmowe' },
      { choice: 'B', label: 'Mogę zapłacić', labelEn: 'Paid is fine', tag: 'platne' },
    ],
  },
  {
    id: 13,
    category: 'Budżet',
    categoryEn: 'Budget',
    question: 'Jeśli płatne, to ile?',
    questionEn: 'If paid, how much?',
    condition: { questionId: 12, choice: 'B' },
    options: [
      { choice: 'A', label: 'Do 30 zł', labelEn: 'Up to 30 PLN', tag: 'tanie' },
      { choice: 'B', label: 'Od 50 zł', labelEn: '50 PLN and up', tag: 'drogie' },
    ],
  },
  {
    id: 14,
    category: 'Towarzystwo',
    categoryEn: 'Company',
    question: 'Z kim idziesz?',
    questionEn: 'Who are you going with?',
    options: [
      { choice: 'A', label: 'Sam / sama', labelEn: 'Solo', tag: 'solo' },
      { choice: 'B', label: 'Z kimś', labelEn: 'With someone', tag: 'grupa' },
    ],
  },
  {
    id: 15,
    category: 'Towarzystwo',
    categoryEn: 'Company',
    question: 'Idziesz z dziećmi?',
    questionEn: 'Are you going with kids?',
    options: [
      { choice: 'A', label: 'Tak', labelEn: 'Yes', tag: 'z_dziecmi' },
      { choice: 'B', label: 'Nie', labelEn: 'No', tag: 'bez_dzieci' },
    ],
  },
  {
    id: 16,
    category: 'Towarzystwo',
    categoryEn: 'Company',
    question: 'Ile lat mają dzieci?',
    questionEn: 'How old are the kids?',
    condition: { questionId: 15, choice: 'A' },
    options: [
      { choice: 'A', label: 'Do 6 lat', labelEn: 'Up to 6 years old', tag: 'dzieci_male' },
      { choice: 'B', label: 'Powyżej 6 lat', labelEn: 'Over 6 years old', tag: 'dzieci_starsze' },
    ],
  },
  {
    id: 17,
    category: 'Towarzystwo',
    categoryEn: 'Company',
    question: 'Potrzebujesz miejsca na wózek?',
    questionEn: 'Do you need stroller access?',
    condition: { questionId: 15, choice: 'A' },
    options: [
      { choice: 'A', label: 'Tak', labelEn: 'Yes', tag: 'wozek' },
      { choice: 'B', label: 'Nie', labelEn: 'No', tag: null },
    ],
  },
  {
    id: 18,
    category: 'Język',
    categoryEn: 'Language',
    question: 'W jakim języku wolisz wydarzenia?',
    questionEn: 'What event language do you prefer?',
    options: [
      { choice: 'A', label: 'Po polsku', labelEn: 'Polish', tag: 'jezyk_pl' },
      { choice: 'B', label: 'W innym języku (EN / UA)', labelEn: 'Other language (EN / UA)', tag: 'jezyk_obcy' },
    ],
  },
]