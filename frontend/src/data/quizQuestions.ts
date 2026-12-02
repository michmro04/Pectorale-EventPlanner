export type ChoiceKey = 'A' | 'B' | 'C' | 'D'

export interface QuizOption {
  choice: ChoiceKey
  label: string
  labelUk: string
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
  categoryUk: string
  categoryEn: string
  question: string
  questionUk: string
  questionEn: string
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
    categoryEn: 'Age',
    question: 'Ile masz lat?',
    questionUk: 'Скільки тобі років?',
    questionEn: 'How old are you?',
    options: [
      { choice: 'A', label: 'Poniżej 26 lat', labelUk: 'До 26 років', labelEn: 'Under 26', tag: 'wiek_ponizej_26' },
      { choice: 'B', label: '26–59 lat', labelUk: '26–59 років', labelEn: '26–59', tag: 'wiek_26_60' },
      { choice: 'C', label: '60 lat i więcej', labelUk: '60 років і більше', labelEn: '60 and over', tag: 'wiek_60_plus' },
    ],
  },
  {
    id: 2,
    category: 'Płeć',
    categoryUk: 'Стать',
    categoryEn: 'Gender',
    question: 'Jaka płeć?',
    questionUk: 'Яка стать?',
    questionEn: 'What is your gender?',
    options: [
      { choice: 'A', label: 'Kobieta', labelUk: 'Жінка', labelEn: 'Female', tag: 'kobieta' },
      { choice: 'B', label: 'Mężczyzna', labelUk: 'Чоловік', labelEn: 'Male', tag: 'mezczyzna' },
      { choice: 'C', label: 'Inna / wolę nie podawać', labelUk: 'Інша / не хочу вказувати', labelEn: 'Other / prefer not to say', tag: null },
    ],
  },
  {
    id: 3,
    category: 'Czas',
    categoryUk: 'Час',
    categoryEn: 'Time',
    question: 'Ile masz czasu?',
    questionUk: 'Скільки маєш часу?',
    questionEn: 'How much time do you have?',
    options: [
      { choice: 'A', label: 'Mniej niż 4 h', labelUk: 'Менше 4 год', labelEn: 'Less than 4 hrs', tag: 'czas_krotki' },
      { choice: 'B', label: 'Więcej niż 4 h', labelUk: 'Більше 4 год', labelEn: 'More than 4 hrs', tag: 'czas_dlugi' },
    ],
  },
  {
    id: 4,
    category: 'Czas',
    categoryUk: 'Час',
    categoryEn: 'Time',
    question: 'Kiedy wolisz wychodzić?',
    questionUk: 'Коли більше любиш виходити?',
    questionEn: 'When do you prefer going out?',
    options: [
      { choice: 'A', label: 'Przed południem', labelUk: 'До обіду', labelEn: 'In the morning', tag: 'rano' },
      { choice: 'B', label: 'Po południu / wieczorem', labelUk: 'Після обіду / ввечері', labelEn: 'Afternoon / evening', tag: null },
    ],
  },
  {
    id: 5,
    category: 'Czas',
    categoryUk: 'Час',
    categoryEn: 'Time',
    question: 'Popołudnie czy wieczór?',
    questionUk: 'Після обіду чи ввечері?',
    questionEn: 'Afternoon or evening?',
    condition: { questionId: 4, choice: 'B' },
    options: [
      { choice: 'A', label: '13:00–17:00', labelUk: '13:00–17:00', labelEn: '1:00 PM – 5:00 PM', tag: 'popoludnie' },
      { choice: 'B', label: '17:00–21:00', labelUk: '17:00–21:00', labelEn: '5:00 PM – 9:00 PM', tag: 'wieczor' },
    ],
  },
  {
    id: 6,
    category: 'Czas',
    categoryUk: 'Час',
    categoryEn: 'Time',
    question: 'Dzisiaj czy jutro?',
    questionUk: 'Сьогодні чи завтра?',
    questionEn: 'Today or tomorrow?',
    options: [
      { choice: 'A', label: 'Dzisiaj', labelUk: 'Сьогодні', labelEn: 'Today', tag: 'dzis' },
      { choice: 'B', label: 'Jutro', labelUk: 'Завтра', labelEn: 'Tomorrow', tag: 'jutro' },
    ],
  },
  {
    id: 7,
    category: 'Miejsce',
    categoryUk: 'Місце',
    categoryEn: 'Place',
    question: 'Gdzie wolisz być?',
    questionUk: 'Де більше хочеш бути?',
    questionEn: 'Where do you prefer to be?',
    options: [
      { choice: 'A', label: 'Na dworze', labelUk: 'На вулиці', labelEn: 'Outdoors', tag: 'outdoor' },
      { choice: 'B', label: 'W środku', labelUk: 'У приміщенні', labelEn: 'Indoors', tag: 'indoor' },
    ],
  },
  {
    id: 8,
    category: 'Miejsce',
    categoryUk: 'Місце',
    categoryEn: 'Place',
    question: 'Jak daleko pojedziesz?',
    questionUk: 'Як далеко готовий/готова поїхати?',
    questionEn: 'How far are you willing to travel?',
    requiresLocation: true,
    options: [
      { choice: 'A', label: 'Blisko domu', labelUk: 'Поруч із домом', labelEn: 'Close to home', tag: 'blisko' },
      { choice: 'B', label: 'Mogę dojechać dalej', labelUk: 'Можу поїхати далі', labelEn: 'Across the city', tag: 'cale_miasto' },
    ],
  },
  {
    id: 19,
    category: 'Transport',
    categoryUk: 'Транспорт',
    categoryEn: 'Transport',
    question: 'Czym chcesz się poruszać?',
    questionUk: 'Чим хочеш пересуватися?',
    questionEn: 'How do you want to get around?',
    options: [
      { choice: 'A', label: 'Auto', labelUk: 'Авто', labelEn: 'Car', tag: 'transport_auto' },
      { choice: 'B', label: 'Komunikacja miejska', labelUk: 'Громадський транспорт', labelEn: 'Public transit', tag: 'transport_komunikacja' },
      { choice: 'C', label: 'Rower', labelUk: 'Велосипед', labelEn: 'Bike', tag: 'transport_rower' },
      { choice: 'D', label: 'Pieszo', labelUk: 'Пішки', labelEn: 'On foot', tag: 'transport_pieszo' },
    ],
  },
  {
    id: 9,
    category: 'Miejsce',
    categoryUk: 'Місце',
    categoryEn: 'Place',
    question: 'Jak się poruszasz?',
    questionUk: 'Як пересуваєшся?',
    questionEn: 'What are your mobility needs?',
    options: [
      {
        choice: 'A',
        label: 'Potrzebuję wygody (mało chodzenia, ławki, winda)',
        labelUk: 'Потрібен комфорт (мало ходьби, лавки, ліфт)',
        labelEn: 'Step-free & comfort (little walking, benches, elevator)',
        tag: 'dostepnosc',
      },
      { choice: 'B', label: 'Bez ograniczeń', labelUk: 'Без обмежень', labelEn: 'No limitations', tag: 'pelna_mobilnosc' },
    ],
  },
  {
    id: 10,
    category: 'Rodzaj',
    categoryUk: 'Формат',
    categoryEn: 'Activity type',
    question: 'Wolisz…',
    questionUk: 'Що більше до вподоби…',
    questionEn: 'Do you prefer…',
    options: [
      { choice: 'A', label: 'Coś spokojnego', labelUk: 'Щось спокійне', labelEn: 'Something calm', tag: 'spokojnie' },
      { choice: 'B', label: 'Coś aktywnego', labelUk: 'Щось активне', labelEn: 'Something active', tag: 'aktywnie' },
    ],
  },
  {
    id: 11,
    category: 'Rodzaj',
    categoryUk: 'Формат',
    categoryEn: 'Activity type',
    question: 'Wolisz…',
    questionUk: 'Що більше до вподоби…',
    questionEn: 'Do you prefer…',
    options: [
      { choice: 'A', label: 'Oglądać / słuchać', labelUk: 'Дивитися / слухати', labelEn: 'Watching / listening', tag: 'widz' },
      { choice: 'B', label: 'Brać udział (warsztaty, gry)', labelUk: 'Брати участь (майстер-класи, ігри)', labelEn: 'Participating (workshops, games)', tag: 'uczestnik' },
    ],
  },
  {
    id: 12,
    category: 'Budżet',
    categoryUk: 'Бюджет',
    categoryEn: 'Budget',
    question: 'Ile chcesz wydać?',
    questionUk: 'Скільки хочеш витратити?',
    questionEn: 'How much do you want to spend?',
    options: [
      { choice: 'A', label: 'Za darmo', labelUk: 'Безкоштовно', labelEn: 'Free', tag: 'darmowe' },
      { choice: 'B', label: 'Mogę zapłacić', labelUk: 'Можу заплатити', labelEn: 'Paid is fine', tag: 'platne' },
    ],
  },
  {
    id: 13,
    category: 'Budżet',
    categoryUk: 'Бюджет',
    categoryEn: 'Budget',
    question: 'Jeśli płatne, to ile?',
    questionUk: 'Якщо платно, то скільки?',
    questionEn: 'If paid, how much?',
    condition: { questionId: 12, choice: 'B' },
    options: [
      { choice: 'A', label: 'Do 50 zł', labelUk: 'До 50 зл', labelEn: 'Up to 50 PLN', tag: 'tanie' },
      { choice: 'B', label: 'Powyżej 50 zł', labelUk: 'Понад 50 зл', labelEn: 'Over 50 PLN', tag: 'drogie' },
    ],
  },
  {
    id: 14,
    category: 'Towarzystwo',
    categoryUk: 'Компанія',
    categoryEn: 'Company',
    question: 'Z kim idziesz?',
    questionUk: 'З ким ідеш?',
    questionEn: 'Who are you going with?',
    options: [
      { choice: 'A', label: 'Sam / sama', labelUk: 'Сам / сама', labelEn: 'Solo', tag: 'solo' },
      { choice: 'B', label: 'Z kimś', labelUk: 'З кимось', labelEn: 'With someone', tag: 'grupa' },
    ],
  },
  {
    id: 15,
    category: 'Towarzystwo',
    categoryUk: 'Компанія',
    categoryEn: 'Company',
    question: 'Idziesz z dziećmi?',
    questionUk: 'Ідеш із дітьми?',
    questionEn: 'Are you going with kids?',
    condition: { questionId: 14, choice: 'B' },
    options: [
      { choice: 'A', label: 'Tak', labelUk: 'Так', labelEn: 'Yes', tag: 'z_dziecmi' },
      { choice: 'B', label: 'Nie', labelUk: 'Ні', labelEn: 'No', tag: 'bez_dzieci' },
    ],
  },
  {
    id: 16,
    category: 'Towarzystwo',
    categoryUk: 'Компанія',
    categoryEn: 'Company',
    question: 'Ile lat mają dzieci?',
    questionUk: 'Скільки років дітям?',
    questionEn: 'How old are the kids?',
    condition: { questionId: 15, choice: 'A' },
    options: [
      { choice: 'A', label: 'Do 6 lat', labelUk: 'До 6 років', labelEn: 'Up to 6 years old', tag: 'dzieci_male' },
      { choice: 'B', label: 'Powyżej 6 lat', labelUk: 'Старше 6 років', labelEn: 'Over 6 years old', tag: 'dzieci_starsze' },
    ],
  },
  {
    id: 17,
    category: 'Towarzystwo',
    categoryUk: 'Компанія',
    categoryEn: 'Company',
    question: 'Potrzebujesz miejsca na wózek?',
    questionUk: 'Чи потрібне місце для дитячого візка?',
    questionEn: 'Do you need stroller access?',
    condition: { questionId: 16, choice: 'A' },
    options: [
      { choice: 'A', label: 'Tak', labelUk: 'Так', labelEn: 'Yes', tag: 'wozek' },
      { choice: 'B', label: 'Nie', labelUk: 'Ні', labelEn: 'No', tag: null },
    ],
  },
  {
    id: 18,
    category: 'Język',
    categoryUk: 'Мова',
    categoryEn: 'Language',
    question: 'W jakim języku wolisz wydarzenia?',
    questionUk: 'Якою мовою бажаєш події?',
    questionEn: 'What event language do you prefer?',
    options: [
      { choice: 'A', label: 'Po polsku', labelUk: 'Польською', labelEn: 'Polish', tag: 'jezyk_pl' },
      { choice: 'B', label: 'W innym języku (EN / UA)', labelUk: 'Іншою мовою (EN / UA)', labelEn: 'Other language (EN / UA)', tag: 'jezyk_obcy' },
    ],
  },
]