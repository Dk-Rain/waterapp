# Water (Spotter – RouteGuard)

**Water** is a weather-aware freight route planning and operations dashboard. A **Django REST Framework** backend handles routing, checkpoint sampling, weather forecasts, load-aware risk scoring, route ranking, and persistence, while a **React + TypeScript** frontend renders the operations dashboard, interactive Mapbox GL JS corridor map, charts, and 0–48 hour forecast controls.

> For a screen-by-screen tour of the app, see [docs/WALKTHROUGH.md](docs/WALKTHROUGH.md). For backend-specific setup, see [backend/README.md](backend/README.md).

---

## Architecture & Tech Stack

| Layer        | Technology                                                                               | Responsibility                                                                     |
| ------------ | ---------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| **Frontend** | React 19, TypeScript, TanStack Start & Router, Tailwind CSS v4, Mapbox GL JS, Recharts   | Operations dashboard, sidebar navigation, forms, route map, charts, `0–48h` UI     |
| **Backend**  | Django 6, Django REST Framework, `django-cors-headers`, `httpx`                          | REST APIs, HERE Routing v8, Open-Meteo forecasts, risk engine, route ranking       |
| **Database** | PostgreSQL (`DATABASE_URL` via `psycopg` + `dj-database-url`) with SQLite local fallback | Persists trips, route options, checkpoints, 0–48h weather records, recommendations |

---

## Backend Apps (`backend/`)

- **`trips`** — Journey creation, orchestration (`POST /api/trips/analyse/`), forecast re-scoring (`GET /api/trips/<id>/forecast/?hour=0..48`), trip history (`GET /api/trips/`), and readiness (`GET /api/health/`).
- **`routing`** — HERE Geocoding v1 & Routing API v8 integration (up to 3 truck route alternatives + Flexible Polyline decoder, with Mapbox fallback if `HERE_API_KEY` is unset) and a distance-based checkpoint generator supporting **`10`**, **`25`**, or **`50` mile** intervals.
- **`weather`** — Open-Meteo Forecast API client retrieving `0–48` hour hourly `wind_speed_10m`, `wind_gusts_10m`, `rain`, `snowfall` (converted to `in/hr`), and `precipitation`.
- **`risk_engine`** — Classifies every checkpoint across 5 severity tiers and applies truck cargo weight rules.
- **`recommendations`** — Ranks alternative routes and generates dispatch rationale.

---

## API Endpoints

| Method | Endpoint                          | Description                                                                       |
| ------ | --------------------------------- | --------------------------------------------------------------------------------- |
| `GET`  | `/api/health/`                    | Returns API status, active database engine, and active routing provider           |
| `GET`  | `/api/trips/`                     | Lists the 20 most recent analysed trips and their recommended routes              |
| `POST` | `/api/trips/analyse/`             | Analyses routes, checkpoints (`10`/`25`/`50` mi), load rules, and `0–48h` weather |
| `GET`  | `/api/trips/<id>/forecast/?hour=` | Re-scores and re-ranks a saved trip for any hour offset (`0–48`)                  |

---

## Weather Thresholds, Load Rules & Route Ranking

### Checkpoint Weather Thresholds

| Condition | Low         | Moderate       | High           | Severe         | No Travel   |
| --------- | ----------- | -------------- | -------------- | -------------- | ----------- |
| **Wind**  | `< 25 mph`  | `25–34 mph`    | `35–44 mph`    | `45–54 mph`    | `>= 55 mph` |
| **Rain**  | `< 0.10/hr` | `0.10–0.25/hr` | `0.25–0.50/hr` | `0.50–1.00/hr` | `> 1.00/hr` |
| **Snow**  | `< 0.5/hr`  | `0.5–1.0/hr`   | `1.0–2.0/hr`   | `2.0–3.0/hr`   | `> 3.0/hr`  |

### Cargo Load Rules

- `>= 55 mph` wind → **No Travel** for any load
- `45–54 mph` wind + `> 30,000 lb` → **No Travel**
- `35–44 mph` wind + `> 40,000 lb` → **Severe**

### Route Recommendation Priority

1. Avoid **No Travel** miles and prefer fewest **Severe** miles
2. Fewest **High** risk miles
3. Lowest average risk
4. Shortest travel time

---

## Project Structure

```text
WATER/
├── .env.example
├── package.json
├── tsconfig.json
├── docs/
│   └── WALKTHROUGH.md                  # Screen-by-screen user & developer guide
├── backend/
│   ├── README.md
│   ├── requirements.txt
│   ├── manage.py
│   ├── routeguard/                     # Django settings & URL routing (/api/)
│   ├── trips/                          # Trip model, orchestration & REST endpoints
│   ├── routing/                        # HERE v8 routing, flexpolyline & checkpoints
│   ├── weather/                        # Open-Meteo 0-48h batch forecast service
│   ├── risk_engine/                    # Wind/rain/snow thresholds & load rules
│   └── recommendations/                # Route ranking & recommendation rationale
└── frontend/
    ├── vite.config.ts                  # Proxies /api/* to Django (127.0.0.1:8000)
    ├── vitest.config.ts
    └── src/
        ├── global.css                  # Tailwind v4 tokens & shared component classes
        ├── lib/route-analysis.ts       # Django API client & 0-48h slider projection
        ├── routes/
        │   ├── __root.tsx
        │   └── index.tsx               # Main dashboard layout & view state
        └── features/
            ├── navigation/             # Collapsible sidebar & account menu
            ├── dashboard/              # Overview, search bar, notifications, shared data
            ├── routes/                 # Journey form, route cards, risk indicator & map
            ├── journeys/               # Active journeys view
            ├── fleet/                  # Fleet units view
            ├── risk-reports/           # Corridor risk reports view
            └── settings/               # Threshold preferences view
```

---

## Getting Started

### 1. Environment Variables

Copy `.env.example` to `.env` in the repository root:

```sh
cp .env.example .env
```

Configure `.env`:

```env
VITE_MAPBOX_ACCESS_TOKEN=pk.your_public_mapbox_token_here
HERE_API_KEY=your_here_api_key_here
# Optional PostgreSQL connection (falls back to backend/db.sqlite3 if unset):
# DATABASE_URL=postgres://postgres:postgres@127.0.0.1:5432/routeguard
```

> If `HERE_API_KEY` is not set yet, the backend falls back to `VITE_MAPBOX_ACCESS_TOKEN` for routing so you can still run analyses locally until your HERE key is added.

### 2. Start the Django Backend

If setting up from scratch without an existing venv:

```sh
python -m venv backend/.venv
backend\.venv\Scripts\python.exe -m pip install -r backend/requirements.txt
```

Apply migrations and start the Django server:

```sh
cd backend
.\.venv\Scripts\python.exe manage.py migrate
.\.venv\Scripts\python.exe manage.py runserver
```

Django serves the REST API at `http://127.0.0.1:8000/api/`.

### 3. Start the React Frontend

From the repository root:

```sh
npm install
npm run dev
```

Vite runs at `http://localhost:5173` and proxies `/api/*` requests directly to Django (`http://127.0.0.1:8000`).

---

## Scripts & Verification

| Check             | Command                                                   |
| ----------------- | --------------------------------------------------------- |
| Backend unit/API  | `cd backend && .\.venv\Scripts\python.exe manage.py test` |
| TypeScript check  | `npx tsc --noEmit`                                        |
| Frontend tests    | `npm test`                                                |
| Lint & formatting | `npm run lint`                                            |
| Production build  | `npm run build`                                           |
