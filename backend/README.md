# Backend (`routeguard` Django REST API)

Django handles routing, checkpoint generation, Open-Meteo weather forecasts, weather/load risk classification, route ranking, and persistence for **Spotter – RouteGuard (Water)**.

## Django Apps

- `trips`: Journey creation, orchestration (`POST /api/trips/analyse/`), forecast re-scoring (`GET /api/trips/<id>/forecast/?hour=0..48`), trip history (`GET /api/trips/`), and health check (`GET /api/health/`).
- `routing`: HERE Routing API v8 integration (up to 3 truck alternatives + Flexible Polyline decoder, with Mapbox fallback if `HERE_API_KEY` is unset) and `10 / 25 / 50` mile checkpoint generator.
- `weather`: Open-Meteo 0–48 hour hourly forecast service (`wind_speed_10m`, `wind_gusts_10m`, `rain`, `snowfall` converted to `in/hr`, `precipitation`).
- `risk_engine`: Weather threshold classification (`Low`, `Moderate`, `High`, `Severe`, `No Travel`) and truck cargo weight rules.
- `recommendations`: Route ranking engine preferring fewest `No Travel` / `Severe` miles, fewest `High` miles, lowest average risk, and shortest travel time.

## Setup & Commands

```sh
cd backend
.\.venv\Scripts\python.exe manage.py migrate
.\.venv\Scripts\python.exe manage.py test
.\.venv\Scripts\python.exe manage.py runserver
```

Configure `DATABASE_URL` in the root `.env` to use PostgreSQL (defaults to `backend/db.sqlite3` when `DATABASE_URL` is unset) and set `HERE_API_KEY` for HERE Routing API v8.
