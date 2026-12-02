import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'

export type Lang = 'pl' | 'uk' | 'en'

const STORAGE_KEY = 'gdansk_lang'

const TRANSLATIONS = {
  pl: {
    // AccessibilityBar
    a11yBarTitle: 'Dostępność i widok',
    themeGroupLabel: 'Motyw kolorystyczny',
    light: 'Jasny',
    dark: 'Ciemny',
    highContrast: 'Wysoki kontrast',
    on: 'WŁ.',
    off: 'WYŁ.',
    fontGroupLabel: 'Rozmiar czcionki',
    fontSmall: 'Mała',
    fontMedium: 'Średnia',
    fontLarge: 'Duża',
    langLabel: 'Język',

    // StartChoice
    appBadge: 'Gdańsk na dziś',
    startTitle: 'Masz wolny czas. Jak go dziś spędzimy?',
    startSubtitle: 'Wybierz ścieżkę — w kilka kroków ułożymy gotowy plan dnia.',
    knownTitle: 'Wiem, co chcę robić',
    knownDesc: 'Podaj czas, punkt startu, budżet i zainteresowania — od razu dostaniesz konkretny plan.',
    quizTitle: 'Nie wiem, co chcę robić',
    quizDesc: 'Odpowiedz na kilka szybkich pytań w formie kafelków, a my dobierzemy plan pod Twój nastrój.',
    seniorTitle: 'Tryb prosty dla seniora',
    seniorDesc: 'Duże przyciski, tylko kilka prostych pytań. Kliknij tutaj.',
    seniorExit: 'Wyjdź z trybu prostego',
    seniorNext: 'Pokaż inne wydarzenie',

    // AddressPicker
    addressLabel: 'Skąd ruszasz? (wpisz adres/przystanek, kliknij na mapie lub użyj GPS)',
    addressPlaceholder: 'np. Pilotów 11, Wrzeszcz PKP, Długi Targ...',
    useGps: 'Użyj GPS',
    gpsUnsupported: 'Przeglądarka nie obsługuje GPS — wpisz adres lub kliknij na mapie.',
    gpsFetching: 'Pobieram lokalizację GPS...',
    gpsDenied: 'Brak dostępu do GPS — wpisz adres lub kliknij punkt na mapie.',
    myLocation: 'Moja lokalizacja',
    mapChecking: 'Sprawdzam adres klikniętego punktu...',
    mapSelected: 'Wybrano punkt na mapie',
    districtSelected: 'Wybrano dzielnicę',
    coordsLabel: 'Współrzędne',

    // DiscoveryQuiz
    backToChoice: 'Wróć do wyboru',
    prevQuestion: 'Poprzednie pytanie',
    locationRequiredQuiz: 'Podaj najpierw skąd ruszasz (wybierz adres z listy, kliknij na mapie lub użyj GPS).',
    sendingQuiz: 'Wysyłam odpowiedzi i szukam propozycji...',
    backendErrorFallback: 'Nie udało się połączyć z backendem. Sprawdź, czy serwer działa.',

    // KnownForm
    backToPath: 'Wróć do wyboru ścieżki',
    knownBadge: 'Konfigurator planu',
    knownHeading: 'Ustal parametry swojego wyjścia',
    knownSubheading: 'Podaj ramy czasowe, punkt startu i budżet — dobierzemy konkretne wydarzenie i dojazd.',
    secTimeTitle: '1. Kiedy i w jakich godzinach?',
    dayLabel: 'Dzień',
    today: 'Dzisiaj',
    tomorrow: 'Jutro',
    startFromLabel: 'Start od godziny',
    freeUntilLabel: 'Wolny czas do',
    secBudgetTitle: '3. Budżet i sposób poruszania się',
    maxBudgetLabel: 'Maksymalny budżet na osobę',
    freeOnly: '0 zł (tylko darmowe)',
    upToPln: 'do {amount} zł',
    currencyShort: 'zł',
    transportLabel: 'Środek transportu',
    secInterestsTitle: '4. Co Cię interesuje?',
    environmentLabel: 'Otoczenie',
    envAny: 'Obojętnie',
    envIndoor: 'Pod dachem (w środku)',
    envOutdoor: 'Na świeżym powietrzu',
    extrasLabel: 'Dodatkowe potrzeby i dostępność',
    keywordLabel: 'Szukasz czegoś konkretnego? (opcjonalnie)',
    keywordPlaceholder: 'np. koncert jazzowy, planszówki, teatr, bieganie...',
    locationRequiredForm: 'Podaj punkt startu (wpisz adres z listy, kliknij na mapie lub użyj GPS).',
    timeError: 'Godzina zakończenia musi być późniejsza niż godzina startu.',
    submittingBtn: 'Czekam na odpowiedź z backendu...',
    submitBtn: 'Pokaż moją propozycję na dziś →',

    // DayRoadmap
    noEventsFound: 'Brak wydarzeń spełniających wybrane kryteria.',
    backAndChange: 'Wróć i zmień odpowiedzi',
    newSearch: 'Nowe wyszukiwanie',
    saveJpg: 'Zapisz JPG',
    downloadPdf: 'Pobierz PDF',
    bestMatchBadge: 'Najlepsze dopasowanie • Propozycja {current} z {total}',
    roadmapHeading: 'Twoja propozycja w Gdańsku',
    departureLabel: 'Wyjście',
    changeBtn: 'zmień',
    saveBtn: 'Zapisz',
    startFromPrefix: 'Start z:',
    routeCalculating: 'przeliczam trasę na backendzie...',
    routeReady: 'Trasa wyliczona przez backend',
    routeApproxMin: 'ok. {min} min',
    routeNoCoords: 'brak dokładnych współrzędnych miejsca',
    routePending: 'trasa zostanie wyliczona przez moduł routingu',
    defaultEventCategory: 'Wydarzenie',
    noData: 'brak danych',
    eventLink: 'Zobacz szczegóły wydarzenia',
    indoors: 'Pod dachem',
    outdoors: 'Na zewnątrz',
    matchScore: 'Dopasowanie:',
    swapEvent: 'Zamień wydarzenie',
    hourLabel: 'Godzina',
    addressFieldLabel: 'Adres',
    ticketsLabel: 'Wstęp / Bilety',
    collapseDesc: 'Zwiń opis',
    expandDesc: 'Pokaż pełny opis',
    destinationPrefix: 'Cel:',

    // Transport labels
    transport_pieszo: 'Pieszo',
    transport_rower: 'Rower',
    transport_komunikacja: 'Komunikacja miejska',
    transport_auto: 'Auto',
  },
  uk: {
    // AccessibilityBar
    a11yBarTitle: 'Доступність і вигляд',
    themeGroupLabel: 'Кольорова тема',
    light: 'Світла',
    dark: 'Темна',
    highContrast: 'Високий контраст',
    on: 'УВІМК.',
    off: 'ВИМК.',
    fontGroupLabel: 'Розмір шрифту',
    fontSmall: 'Малий',
    fontMedium: 'Середній',
    fontLarge: 'Великий',
    langLabel: 'Мова',

    // StartChoice
    appBadge: 'Гданськ на сьогодні',
    startTitle: 'Маєш вільний час. Як проведемо його сьогодні?',
    startSubtitle: 'Обери шлях — за кілька кроків складемо готовий план.',
    knownTitle: 'Я знаю, що хочу робити',
    knownDesc: 'Вкажи час, точку старту, бюджет та інтереси — одразу отримаєш конкретну пропозицію.',
    quizTitle: 'Не знаю, що хочу робити',
    quizDesc: 'Дай відповідь на кілька швидких запитань, і ми підберемо подію під твій настрій.',
    seniorTitle: 'Простий режим для старших людей',
    seniorDesc: 'Великі кнопки, лише кілька простих запитань. Натисніть тут.',
    seniorExit: 'Вийти з простого режиму',
    seniorNext: 'Показати іншу подію',

    // AddressPicker
    addressLabel: 'Звідки вирушаєш? (введи адресу/зупинку, натисни на мапі або використай GPS)',
    addressPlaceholder: 'напр. Pilotów 11, Wrzeszcz PKP, Długi Targ...',
    useGps: 'Використати GPS',
    gpsUnsupported: 'Браузер не підтримує GPS — введи адресу або натисни на мапі.',
    gpsFetching: 'Визначаю місцезнаходження GPS...',
    gpsDenied: 'Немає доступу до GPS — введи адресу або обери точку на мапі.',
    myLocation: 'Моє місцезнаходження',
    mapChecking: 'Перевіряю адресу обраної точки...',
    mapSelected: 'Обрано точку на мапі',
    districtSelected: 'Обрано район',
    coordsLabel: 'Координати',

    // DiscoveryQuiz
    backToChoice: 'Назад до вибору',
    prevQuestion: 'Попереднє запитання',
    locationRequiredQuiz: 'Спочатку вкажи, звідки вирушаєш (обери адресу зі списку, натисни на мапі або використай GPS).',
    sendingQuiz: 'Надсилаю відповіді та шукаю пропозиції...',
    backendErrorFallback: 'Не вдалося з’єднатися з сервером. Перевір, чи працює бекенд.',

    // KnownForm
    backToPath: 'Назад до вибору шляху',
    knownBadge: 'Конфігуратор плану',
    knownHeading: 'Вкажи параметри свого виходу',
    knownSubheading: 'Задай часові рамки, точку старту та бюджет — підберемо конкретну подію і маршрут.',
    secTimeTitle: '1. Коли і в які години?',
    dayLabel: 'День',
    today: 'Сьогодні',
    tomorrow: 'Завтра',
    startFromLabel: 'Початок з',
    freeUntilLabel: 'Вільний час до',
    secBudgetTitle: '3. Бюджет і спосіб пересування',
    maxBudgetLabel: 'Максимальний бюджет на особу',
    freeOnly: '0 зл (лише безкоштовні)',
    upToPln: 'до {amount} зл',
    currencyShort: 'зл',
    transportLabel: 'Вид транспорту',
    secInterestsTitle: '4. Що тебе цікавить?',
    environmentLabel: 'Місце проведення',
    envAny: 'Байдуже',
    envIndoor: 'У приміщенні',
    envOutdoor: 'На свіжому повітрі',
    extrasLabel: 'Додаткові потреби та доступність',
    keywordLabel: 'Шукаєш щось конкретне? (необов’язково)',
    keywordPlaceholder: 'напр. джазовий концерт, настільні ігри, театр, біг...',
    locationRequiredForm: 'Вкажи точку старту (обери адресу зі списку, натисни на мапі або використай GPS).',
    timeError: 'Час завершення має бути пізнішим за час початку.',
    submittingBtn: 'Очікую відповідь від сервера...',
    submitBtn: 'Показати мою пропозицію на сьогодні →',

    // DayRoadmap
    noEventsFound: 'Немає подій, що відповідають обраним критеріям.',
    backAndChange: 'Повернутися та змінити відповіді',
    newSearch: 'Новий пошук',
    saveJpg: 'Зберегти JPG',
    downloadPdf: 'Завантажити PDF',
    bestMatchBadge: 'Найкращий збіг • Пропозиція {current} з {total}',
    roadmapHeading: 'Твоя пропозиція у Гданську',
    departureLabel: 'Вихід',
    changeBtn: 'змінити',
    saveBtn: 'Зберегти',
    startFromPrefix: 'Старт з:',
    routeCalculating: 'розраховую маршрут на сервері...',
    routeReady: 'Маршрут розраховано сервером',
    routeApproxMin: 'прибл. {min} хв',
    routeNoCoords: 'немає точних координат місця',
    routePending: 'маршрут буде розраховано модулем навігації',
    defaultEventCategory: 'Подія',
    noData: 'немає даних',
    eventLink: 'Переглянути деталі події',
    indoors: 'У приміщенні',
    outdoors: 'На вулиці',
    matchScore: 'Збіг:',
    swapEvent: 'Замінити подію',
    hourLabel: 'Час',
    addressFieldLabel: 'Адреса',
    ticketsLabel: 'Вхід / Квитки',
    collapseDesc: 'Згорнути опис',
    expandDesc: 'Показати повний опис',
    destinationPrefix: 'Мета:',

    // Transport labels
    transport_pieszo: 'Пішки',
    transport_rower: 'Велосипед',
    transport_komunikacja: 'Громадський транспорт',
    transport_auto: 'Авто',
  },
  en: {
    // AccessibilityBar
    a11yBarTitle: 'Accessibility & View',
    themeGroupLabel: 'Color theme',
    light: 'Light',
    dark: 'Dark',
    highContrast: 'High contrast',
    on: 'ON',
    off: 'OFF',
    fontGroupLabel: 'Font size',
    fontSmall: 'Small',
    fontMedium: 'Medium',
    fontLarge: 'Large',
    langLabel: 'Language',

    // StartChoice
    appBadge: 'Gdańsk Today',
    startTitle: 'You have free time. How should we spend it today?',
    startSubtitle: 'Pick a path — we will put together a tailored plan in just a few steps.',
    knownTitle: 'I know what I want to do',
    knownDesc: 'Enter your timeframe, starting point, budget, and interests to get a concrete plan right away.',
    quizTitle: "I don't know what to do",
    quizDesc: 'Answer a few quick tile questions and we will match an event to your mood.',
    seniorTitle: 'Simple mode for seniors',
    seniorDesc: 'Big buttons, just a few simple questions. Click here.',
    seniorExit: 'Leave simple mode',
    seniorNext: 'Show another event',

    // AddressPicker
    addressLabel: 'Where are you starting from? (type an address/stop, click the map, or use GPS)',
    addressPlaceholder: 'e.g. Pilotów 11, Wrzeszcz PKP, Długi Targ...',
    useGps: 'Use GPS',
    gpsUnsupported: 'Your browser does not support GPS — type an address or click on the map.',
    gpsFetching: 'Getting GPS location...',
    gpsDenied: 'GPS access denied — type an address or click a point on the map.',
    myLocation: 'My location',
    mapChecking: 'Looking up the clicked address...',
    mapSelected: 'Selected point on map',
    districtSelected: 'Selected district',
    coordsLabel: 'Coordinates',

    // DiscoveryQuiz
    backToChoice: 'Back to start',
    prevQuestion: 'Previous question',
    locationRequiredQuiz: 'Please enter your starting point first (pick from list, click the map, or use GPS).',
    sendingQuiz: 'Sending answers and finding suggestions...',
    backendErrorFallback: 'Could not connect to the backend. Check if the server is running.',

    // KnownForm
    backToPath: 'Back to path selection',
    knownBadge: 'Plan configurator',
    knownHeading: 'Set your outing preferences',
    knownSubheading: 'Provide your timeframe, starting point, and budget — we will match an event and route.',
    secTimeTitle: '1. When and for how long?',
    dayLabel: 'Day',
    today: 'Today',
    tomorrow: 'Tomorrow',
    startFromLabel: 'Start from',
    freeUntilLabel: 'Free until',
    secBudgetTitle: '3. Budget and transport',
    maxBudgetLabel: 'Max budget per person',
    freeOnly: '0 PLN (free only)',
    upToPln: 'up to {amount} PLN',
    currencyShort: 'PLN',
    transportLabel: 'Transport mode',
    secInterestsTitle: '4. What are you interested in?',
    environmentLabel: 'Environment',
    envAny: 'Either',
    envIndoor: 'Indoors',
    envOutdoor: 'Outdoors',
    extrasLabel: 'Extra needs & accessibility',
    keywordLabel: 'Looking for something specific? (optional)',
    keywordPlaceholder: 'e.g. jazz concert, board games, theater, running...',
    locationRequiredForm: 'Please enter your starting point (pick from list, click the map, or use GPS).',
    timeError: 'End time must be later than start time.',
    submittingBtn: 'Waiting for backend response...',
    submitBtn: 'Show my plan for today →',

    // DayRoadmap
    noEventsFound: 'No events found matching your criteria.',
    backAndChange: 'Go back and change answers',
    newSearch: 'New search',
    saveJpg: 'Save JPG',
    downloadPdf: 'Download PDF',
    bestMatchBadge: 'Best match • Suggestion {current} of {total}',
    roadmapHeading: 'Your suggestion in Gdańsk',
    departureLabel: 'Departure',
    changeBtn: 'change',
    saveBtn: 'Save',
    startFromPrefix: 'Start from:',
    routeCalculating: 'calculating route on backend...',
    routeReady: 'Route calculated by backend',
    routeApproxMin: 'approx. {min} min',
    routeNoCoords: 'exact venue coordinates unavailable',
    routePending: 'route will be calculated by the routing module',
    defaultEventCategory: 'Event',
    noData: 'no data',
    eventLink: 'View event details',
    indoors: 'Indoors',
    outdoors: 'Outdoors',
    matchScore: 'Match score:',
    swapEvent: 'Swap event',
    hourLabel: 'Time',
    addressFieldLabel: 'Address',
    ticketsLabel: 'Admission / Tickets',
    collapseDesc: 'Show less',
    expandDesc: 'Show full description',
    destinationPrefix: 'Destination:',

    // Transport labels
    transport_pieszo: 'On foot',
    transport_rower: 'Bike',
    transport_komunikacja: 'Public transit',
    transport_auto: 'Car',
  },
} as const

export type TranslationDict = {
  [K in keyof (typeof TRANSLATIONS)['pl']]: string
}

interface LanguageContextValue {
  lang: Lang
  setLang: (next: Lang) => void
  t: TranslationDict
}

const LanguageContext = createContext<LanguageContextValue | null>(null)

function getInitialLang(): Lang {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved === 'uk' || saved === 'en') return saved
  } catch {
    // ignoruj błędy localStorage
  }
  return 'pl'
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>(getInitialLang)

  useEffect(() => {
    document.documentElement.lang = lang
    try {
      localStorage.setItem(STORAGE_KEY, lang)
    } catch {
      // ignoruj błędy localStorage
    }
  }, [lang])

  return (
    <LanguageContext.Provider value={{ lang, setLang, t: TRANSLATIONS[lang] }}>
      {children}
    </LanguageContext.Provider>
  )
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext)
  if (!ctx) {
    throw new Error('useLanguage must be used inside LanguageProvider')
  }
  return ctx
}