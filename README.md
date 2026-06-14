# Youhap Home-Visit Transport Calculator

Mobile-first PWA for a physiotherapist to price home visits by real-road
driving distance. See [CLAUDE.md](CLAUDE.md) for domain rules and
[PLAN.md](PLAN.md) for the build roadmap.

## Setup

1. Install dependencies (also builds the shared package):
   ```
   npm install
   ```
2. Get a free OpenRouteService Standard API key from
   https://openrouteservice.org/dev/#/signup and put it in `backend/.env`
   (copy from `backend/.env.example`):
   ```
   ORS_API_KEY=your-key-here
   PORT=3000
   ```
3. Copy `frontend/.env.example` to `frontend/.env` and point it at the
   backend:
   ```
   VITE_API_BASE_URL=https://localhost:3000
   ```

## Run

```
npm run dev:backend    # Express proxy on http://localhost:3000
npm run dev:frontend   # Vite dev server (HTTPS, for Geolocation/PWA)
```

## Test

```
npm test               # pricing module unit tests (shared/)
```

## Structure

- `shared/` — pure pricing logic + config, used by both frontend and backend.
- `backend/` — Express proxy that holds the ORS API key and exposes
  `/api/geocode`, `/api/reverse`, `/api/route`, `/api/quote`.
- `frontend/` — React + Vite PWA (Leaflet map, start-point selector,
  manual-km offline override).
