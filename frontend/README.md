## 🌐 Wersja online (Live Demo)

Aplikacja jest wdrożona w chmurze i gotowa do użycia bezpośrednio w przeglądarce bez pobierania kodu:

* **Aplikacja (Frontend - Cloudflare Pages):** https://pectorale-eventplanner.pages.dev
* **Backend API (Render - FastAPI)** 
* **Auto-deploy**: każdy merge do gałęzi main automatycznie aktualizuje frontend i backend.

---

## Główne funkcjonalności
* **Dwie ścieżki planowania:** formularz konkretnych parametrów (*„Wiem, co chcę robić”*) lub adaptacyjny quiz kafelkowy (*„Nie wiem, co chcę robić”*).
* **Punkt startowy:** wyszukiwarka adresów i przystanków (Photon), wybór punktu na mapie (Leaflet/OSM), GPS lub szybki wybór dzielnicy Gdańska.
* **Rekomendacje i nawigacja:** ranking wydarzeń na podstawie 39 tagów i odległości, podgląd trasy dojazdu, podmiana propozycji jednym kliknięciem oraz eksport do **JPG / PDF**.
* **Dostępność i języki:** przełącznik **PL / UA/EN**, regulacja rozmiaru czcionki (`A-` / `A` / `A+`) oraz 4 motywy (jasny, ciemny i dwa tryby wysokiego kontrastu).

---

## 💻 Uruchomienie lokalne (z konsoli w 2 terminalach)

### Wymagania wstępne
Przed uruchomieniem upewnij się, że masz zainstalowane:
* **Python 3.10+** (wraz z menedżerem pakietów `pip`)
* **Node.js 18+** (wraz z menedżerem pakietów `npm`)
* **Git**

### Krok 1: Pobranie repozytorium
```bash
git clone https://github.com/michmro04/Pectorale-EventPlanner.git
cd Pectorale-EventPlanner
```

Projekt składa się z backendu i frontendu, dlatego należy uruchomić je równolegle w **dwóch osobnych oknach terminala**.

---

### Terminal 1 - Backend (Python + FastAPI)

1. Przejdź do katalogu z backendem:
   ```bash
   cd backend
   ```

2. Utwórz i aktywuj wirtualne środowisko Pythona:
   * **Windows (PowerShell):**
     ```powershell
     python -m venv .venv
     # Jeśli PowerShell zablokuje skrypt, wykonaj najpierw:
     # Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
     .venv\Scripts\Activate.ps1
     ```
   * **Linux / macOS:**
     ```bash
     python3 -m venv .venv
     source .venv/bin/activate
     ```

3. Zainstaluj wymagane biblioteki:
   ```bash
   pip install -r requirements.txt
   ```

4. Uruchom serwer API:
   ```bash
   uvicorn main:app --reload
   ```
   Backend uruchomi się pod adresem `http://127.0.0.1:8000` (interaktywna dokumentacja API: `http://127.0.0.1:8000/docs`).

---

### Terminal 2 - Frontend (React + Vite)

Otwórz **drugi terminal** w głównym katalogu projektu (`Pectorale-EventPlanner`), a następnie:

1. Przejdź do katalogu z frontendem:
   ```bash
   cd frontend
   ```

2. Zainstaluj zależności z `package.json`:
   ```bash
   npm install
   ```

3. Uruchom serwer deweloperski:
   ```bash
   npm run dev
   ```
   Aplikacja otworzy się pod adresem `http://localhost:5173` i automatycznie połączy się z lokalnym backendem działającym w pierwszym terminalu.

   ---

   ## Struktura projektu
```text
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
    └── routing/              # service.py, motis.py (wyznaczanie tras)```