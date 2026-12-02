# Gdańsk na dziś (`Pectorale-EventPlanner`)

Aplikacja webowa pomagająca zaplanować wolny czas w Gdańsku. Odpowiedz na kilka(naście) prostych pytań aby otrzymać wydarzenie niemal idealnie dostosowane pod twoje gusta!

## Wersja online
* **Aplikacja (Frontend):** https://pectorale-eventplanner.pages.dev
* **API (Backend):** Render (FastAPI, dokumentacja pod `/docs`)
* **Auto-deploy:** każdy merge do gałęzi `main` automatycznie aktualizuje frontend i backend.

## Główne funkcjonalności
* **Dwie ścieżki planowania:** formularz konkretnych parametrów (*„Wiem, co chcę robić”*) lub adaptacyjny quiz kafelkowy (*„Nie wiem, co chcę robić”*).
* **Punkt startowy:** wyszukiwarka adresów i przystanków (Photon), wybór punktu na mapie (Leaflet/OSM), GPS lub szybki wybór dzielnicy Gdańska.
* **Rekomendacje i nawigacja:** ranking wydarzeń na podstawie 39 tagów i odległości, podgląd trasy dojazdu, podmiana propozycji jednym kliknięciem oraz eksport do **JPG / PDF**.
* **Dostępność i języki:** przełącznik **PL / UA / EN**, regulacja rozmiaru czcionki (`A-` / `A` / `A+`) oraz 4 motywy (jasny, ciemny i dwa tryby wysokiego kontrastu).

## Jak uruchomić projekt?
**Frontend**:
KONIECZNIE UZUPEŁNIĆ
**Backend**:
Backend składa się z dwóch komponentów, scrapera danych i algorytmu dobierającego miejsca.

Aby uzyskać dane na dzisiejszy dzień:
- tworzymy w folderze trojmiasto-scraper plik .env umieszczając w nim następującą zmienną: `GEMINI_API_KEY=<twoj_klucz_api>` 
- instalujemy plik requirements.txt z folderu trojmiasto-scraper
- uruchamiamy plik **scrape_events.py**

Aby uruchomić algorytm dobierający miejsce:
- instalujemy plik requirements.txt z folderu backend
- w tym samym folderze w terminalu uruchamiamy polecenie `uvicorn main:app --reload`
- Algorytm będzie oczekiwać na zapytania z frontendu

## Struktura projektu
`text
Pectorale-EventPlanner/
├── frontend/                 # React + TypeScript + Vite + Tailwind CSS
│   └── src/
│       ├── components/       # AccessibilityBar, AddressPicker, StartChoice, KnownForm, DiscoveryQuiz, DayRoadmap
│       ├── data/             # quizQuestions.ts (baza pytań PL/UA i dzielnic)
│       ├── i18n/             # LanguageContext.tsx (tłumaczenia PL/UA)
│       ├── types/            # plan.ts (typy danych)
│       └── utils/            # apiClient.ts (komunikacja z API)
└── backend/                  # Python + FastAPI
    ├── main.py               # Endpointy (/api/recommendations, /api/routes, /api/geocode, /api/events)
    ├── models.py             # Modele walidacji Pydantic
    ├── planning/             # events.json, recommendations.py, distance.py
    └── routing/              # service.py, motis.py (wyznaczanie tras)`


## Źródła danych
- https://www.trojmiasto.pl/imprezy/
- https://pg.edu.pl/wydarzenia
- https://ug.edu.pl/news/pl/events

