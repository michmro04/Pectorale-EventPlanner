export type ChoiceKey = 'A' | 'B' | 'C' | 'D'

export interface QuizOption {
  choice: ChoiceKey
  label: string
  labelUk: string
  tag: string | null
}

export interface QuizCondition {
  questionId: number
  choice: ChoiceKey
}

export interface QuizQuestion {
  id: number
  category: string
  categoryUk: string
  question: string
  questionUk: string
  options: QuizOption[]
  condition?: QuizCondition
  requiresLocation?: boolean
}

export interface DistrictPreset {
  name: string
  nameUk: string
  lat: number
  lng: number
}

export const GDANSK_DISTRICTS: DistrictPreset[] = [
  { name: 'Śródmieście', nameUk: 'Середмістя', lat: 54.352, lng: 18.6466 },
  { name: 'Wrzeszcz', nameUk: 'Вжещ', lat: 54.3801, lng: 18.6064 },
  { name: 'Zaspa', nameUk: 'Заспа', lat: 54.3944, lng: 18.5983 },
  { name: 'Przymorze', nameUk: 'Пшиможе', lat: 54.4076, lng: 18.5973 },
  { name: 'Oliwa', nameUk: 'Олива', lat: 54.409, lng: 18.5675 },
  { name: 'Morena', nameUk: 'Морена', lat: 54.3586, lng: 18.5877 },
  { name: 'Orunia', nameUk: 'Оруня', lat: 54.3245, lng: 18.6365 },
  { name: 'Chełm', nameUk: 'Хелм', lat: 54.3396, lng: 18.6223 },
]

export const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 1,
    category: 'Wiek',
    categoryUk: 'Вік',
    question: 'Ile masz lat?',
    questionUk: 'Скільки тобі років?',
    options: [
      { choice: 'A', label: 'Poniżej 26 lat', labelUk: 'До 26 років', tag: 'wiek_ponizej_26' },
      { choice: 'B', label: '26–59 lat', labelUk: '26–59 років', tag: 'wiek_26_60' },
      { choice: 'C', label: '60 lat i więcej', labelUk: '60 років і більше', tag: 'wiek_60_plus' },
    ],
  },
  {
    id: 2,
    category: 'Płeć',
    categoryUk: 'Стать',
    question: 'Jaka płeć?',
    questionUk: 'Яка стать?',
    options: [
      { choice: 'A', label: 'Kobieta', labelUk: 'Жінка', tag: 'kobieta' },
      { choice: 'B', label: 'Mężczyzna', labelUk: 'Чоловік', tag: 'mezczyzna' },
      { choice: 'C', label: 'Inna / wolę nie podawać', labelUk: 'Інша / не хочу вказувати', tag: null },
    ],
  },
  {
    id: 3,
    category: 'Czas',
    categoryUk: 'Час',
    question: 'Ile masz czasu?',
    questionUk: 'Скільки маєш часу?',
    options: [
      { choice: 'A', label: 'Mniej niż 4 h', labelUk: 'Менше 4 год', tag: 'czas_krotki' },
      { choice: 'B', label: 'Więcej niż 4 h', labelUk: 'Більше 4 год', tag: 'czas_dlugi' },
    ],
  },
  {
    id: 4,
    category: 'Czas',
    categoryUk: 'Час',
    question: 'Kiedy wolisz wychodzić?',
    questionUk: 'Коли більше любиш виходити?',
    options: [
      { choice: 'A', label: 'Przed południem', labelUk: 'До обіду', tag: 'rano' },
      { choice: 'B', label: 'Po południu / wieczorem', labelUk: 'Після обіду / ввечері', tag: null },
    ],
  },
  {
    id: 5,
    category: 'Czas',
    categoryUk: 'Час',
    question: 'Popołudnie czy wieczór?',
    questionUk: 'Після обіду чи ввечері?',
    condition: { questionId: 4, choice: 'B' },
    options: [
      { choice: 'A', label: '13:00–17:00', labelUk: '13:00–17:00', tag: 'popoludnie' },
      { choice: 'B', label: '17:00–21:00', labelUk: '17:00–21:00', tag: 'wieczor' },
    ],
  },
  {
    id: 6,
    category: 'Czas',
    categoryUk: 'Час',
    question: 'Dzisiaj czy jutro?',
    questionUk: 'Сьогодні чи завтра?',
    options: [
      { choice: 'A', label: 'Dzisiaj', labelUk: 'Сьогодні', tag: 'dzis' },
      { choice: 'B', label: 'Jutro', labelUk: 'Завтра', tag: 'jutro' },
    ],
  },
  {
    id: 7,
    category: 'Miejsce',
    categoryUk: 'Місце',
    question: 'Gdzie wolisz być?',
    questionUk: 'Де більше хочеш бути?',
    options: [
      { choice: 'A', label: 'Na dworze', labelUk: 'На вулиці', tag: 'outdoor' },
      { choice: 'B', label: 'W środku', labelUk: 'У приміщенні', tag: 'indoor' },
    ],
  },
  {
    id: 8,
    category: 'Miejsce',
    categoryUk: 'Місце',
    question: 'Jak daleko pojedziesz?',
    questionUk: 'Як далеко готовий/готова поїхати?',
    requiresLocation: true,
    options: [
      { choice: 'A', label: 'Blisko domu', labelUk: 'Поруч із домом', tag: 'blisko' },
      { choice: 'B', label: 'Mogę dojechać dalej', labelUk: 'Можу поїхати далі', tag: 'cale_miasto' },
    ],
  },
  {
    id: 19,
    category: 'Transport',
    categoryUk: 'Транспорт',
    question: 'Czym chcesz się poruszać?',
    questionUk: 'Чим хочеш пересуватися?',
    options: [
      { choice: 'A', label: 'Auto', labelUk: 'Авто', tag: 'transport_auto' },
      { choice: 'B', label: 'Komunikacja miejska', labelUk: 'Громадський транспорт', tag: 'transport_komunikacja' },
      { choice: 'C', label: 'Rower', labelUk: 'Велосипед', tag: 'transport_rower' },
      { choice: 'D', label: 'Pieszo', labelUk: 'Пішки', tag: 'transport_pieszo' },
    ],
  },
  {
    id: 9,
    category: 'Miejsce',
    categoryUk: 'Місце',
    question: 'Jak się poruszasz?',
    questionUk: 'Як пересуваєшся?',
    options: [
      {
        choice: 'A',
        label: 'Potrzebuję wygody (mało chodzenia, ławki, winda)',
        labelUk: 'Потрібен комфорт (мало ходьби, лавки, ліфт)',
        tag: 'dostepnosc',
      },
      { choice: 'B', label: 'Bez ograniczeń', labelUk: 'Без обмежень', tag: 'pelna_mobilnosc' },
    ],
  },
  {
    id: 10,
    category: 'Rodzaj',
    categoryUk: 'Формат',
    question: 'Wolisz…',
    questionUk: 'Що більше до вподоби…',
    options: [
      { choice: 'A', label: 'Coś spokojnego', labelUk: 'Щось спокійне', tag: 'spokojnie' },
      { choice: 'B', label: 'Coś aktywnego', labelUk: 'Щось активне', tag: 'aktywnie' },
    ],
  },
  {
    id: 11,
    category: 'Rodzaj',
    categoryUk: 'Формат',
    question: 'Wolisz…',
    questionUk: 'Що більше до вподоби…',
    options: [
      { choice: 'A', label: 'Oglądać / słuchać', labelUk: 'Дивитися / слухати', tag: 'widz' },
      { choice: 'B', label: 'Brać udział (warsztaty, gry)', labelUk: 'Брати участь (майстер-класи, ігри)', tag: 'uczestnik' },
    ],
  },
  {
    id: 12,
    category: 'Budżet',
    categoryUk: 'Бюджет',
    question: 'Ile chcesz wydać?',
    questionUk: 'Скільки хочеш витратити?',
    options: [
      { choice: 'A', label: 'Za darmo', labelUk: 'Безкоштовно', tag: 'darmowe' },
      { choice: 'B', label: 'Mogę zapłacić', labelUk: 'Можу заплатити', tag: 'platne' },
    ],
  },
  {
    id: 13,
    category: 'Budżet',
    categoryUk: 'Бюджет',
    question: 'Jeśli płatne, to ile?',
    questionUk: 'Якщо платно, то скільки?',
    condition: { questionId: 12, choice: 'B' },
    options: [
      { choice: 'A', label: 'Do 50 zł', labelUk: 'До 50 зл', tag: 'tanie' },
      { choice: 'B', label: 'Powyżej 50 zł', labelUk: 'Понад 50 зл', tag: 'drogie' },
    ],
  },
  {
    id: 14,
    category: 'Towarzystwo',
    categoryUk: 'Компанія',
    question: 'Z kim idziesz?',
    questionUk: 'З ким ідеш?',
    options: [
      { choice: 'A', label: 'Sam / sama', labelUk: 'Сам / сама', tag: 'solo' },
      { choice: 'B', label: 'Z kimś', labelUk: 'З кимось', tag: 'grupa' },
    ],
  },
  {
    id: 15,
    category: 'Towarzystwo',
    categoryUk: 'Компанія',
    question: 'Idziesz z dziećmi?',
    questionUk: 'Ідеш із дітьми?',
    condition: { questionId: 14, choice: 'B' },
    options: [
      { choice: 'A', label: 'Tak', labelUk: 'Так', tag: 'z_dziecmi' },
      { choice: 'B', label: 'Nie', labelUk: 'Ні', tag: 'bez_dzieci' },
    ],
  },
  {
    id: 16,
    category: 'Towarzystwo',
    categoryUk: 'Компанія',
    question: 'Ile lat mają dzieci?',
    questionUk: 'Скільки років дітям?',
    condition: { questionId: 15, choice: 'A' },
    options: [
      { choice: 'A', label: 'Do 6 lat', labelUk: 'До 6 років', tag: 'dzieci_male' },
      { choice: 'B', label: 'Powyżej 6 lat', labelUk: 'Старше 6 років', tag: 'dzieci_starsze' },
    ],
  },
  {
    id: 17,
    category: 'Towarzystwo',
    categoryUk: 'Компанія',
    question: 'Potrzebujesz miejsca na wózek?',
    questionUk: 'Чи потрібне місце для дитячого візка?',
    condition: { questionId: 16, choice: 'A' },
    options: [
      { choice: 'A', label: 'Tak', labelUk: 'Так', tag: 'wozek' },
      { choice: 'B', label: 'Nie', labelUk: 'Ні', tag: null },
    ],
  },
  {
    id: 18,
    category: 'Język',
    categoryUk: 'Мова',
    question: 'W jakim języku wolisz wydarzenia?',
    questionUk: 'Якою мовою бажаєш події?',
    options: [
      { choice: 'A', label: 'Po polsku', labelUk: 'Польською', tag: 'jezyk_pl' },
      { choice: 'B', label: 'W innym języku (EN / UA)', labelUk: 'Іншою мовою (EN / UA)', tag: 'jezyk_obcy' },
    ],
  },
]