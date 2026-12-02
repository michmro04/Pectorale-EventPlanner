## 🌐 Wersja online (Live Demo)

Aplikacja jest wdrożona w chmurze i gotowa do użycia bezpośrednio w przeglądarce bez pobierania kodu:

* **Aplikacja (Frontend - Cloudflare Pages):** https://pectorale-eventplanner.pages.dev
* **Backend API (Render - FastAPI)** 
* **Auto-deploy**: każdy merge do gałęzi main automatycznie aktualizuje frontend i backend.

---

## Główne funkcjonalności
- **Dwie ścieżki planowania:** formularz konkretnych parametrów (*„Wiem, co chcę robić”*) lub adaptacyjny quiz kafelkowy (*„Nie wiem, co chcę robić”*).
- **Asystent głosowy AI (ElevenLabs):** rozmowa na żywo z agentem, który zbiera preferencje głosem, wypełnia formularz lub quiz na oczach użytkownika, przełącza propozycje, zmienia ustawienia dostępności i eksportuje plan.
- **Tryb Seniora:** dedykowany przycisk startowy powiększający interfejs, upraszczający widoki, pomijający zbędne pytania i dodający wizualny znacznik kliknięć.
- **Rekomendacje, Plan B i nawigacja:** ranking wydarzeń na podstawie 39 tagów i odległości, interaktywna mapa trasy z przystankami (MOTIS / Transitous), **Plan B na deszcz** (przełączenie na wydarzenia pod dachem i komunikację miejską), edycja odpowiedzi na żywo oraz eksport do **JPG / PDF**.
- **Punkt startowy:** wyszukiwarka adresów i przystanków (Photon), kliknięcie na mapie (Leaflet / OpenStreetMap), lokalizacja GPS lub szybki wybór 8 dzielnic Gdańska.
- **Dostępność, języki i motyw gdański:** przełącznik **PL / UA / EN**, regulacja rozmiaru czcionki (`A-` / `A` / `A+`), 4 motywy (jasny, ciemny oraz dwa tryby wysokiego kontrastu WCAG AAA) i oprawa wizualna inspirowana hanzeatyckim Gdańskiem.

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
   - **Windows (PowerShell):**
     ```powershell
     python -m venv .venv
     # Jeśli PowerShell zablokuje skrypt, wykonaj najpierw:
     # Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
     .venv\Scripts\Activate.ps1
     ```
   - **Linux / macOS:**
     ```bash
     python3 -m venv .venv
     source .venv/bin/activate
     ```

3. Zainstaluj wymagane biblioteki:
   ```bash
   pip install -r requirements.txt
   ```

4. *(Opcjonalnie – dla asystenta głosowego AI)* Skopiuj `.env.example` jako `backend/.env` i uzupełnij klucze ElevenLabs (bez tego pliku wyszukiwanie wydarzeń i tras działa normalnie, nieaktywny będzie jedynie mikrofon):
   ```env
   ROUTING_URL=[https://api.transitous.org](https://api.transitous.org)
   ELEVENLABS_API_KEY=twoj_klucz_api
   ELEVENLABS_AGENT_ID=agent_3901m8szmjp1ej4rtkaat4bnrxq9
   ```

5. Uruchom serwer API:
   ```bash
   uvicorn main:app --reload
   ```
   Backend uruchomi się pod adresem `http://127.0.0.1:8000` (interaktywna dokumentacja API: `http://127.0.0.1:8000/docs`).

---

### Terminal 2 – Frontend (React + Vite)

Otwórz **drugi terminal** w głównym katalogu projektu (`Pectorale-EventPlanner`), a następnie:

1. Przejdź do katalogu z frontendem:
   ```bash
   cd frontend
   ```

2. Zainstaluj wszystkie zależności z `package.json` (w tym React, Leaflet, Tailwind CSS oraz `@elevenlabs/react`):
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
