# CLAUDE.md — Youhap Home-Visit Transport Calculator

> Memory file for Claude Code. Read this first. It defines the project, the
> domain rules, and the guardrails. When something here conflicts with a quick
> assumption, this file wins.

## What this is

A mobile-first tool for a single physiotherapist (Best, owner of Youhap Clinic)
to compute the **travel fee** for a home visit while out in the field. The
physio picks a **start point**, enters the **patient's location**, and gets a
price based on **real-road driving distance**. This is a personal/internal
operations tool, not a public patient-facing app.

- Primary user: the physio, on a phone, sometimes on patchy mobile data.
- UI language: **Thai first** (the user is bilingual; keep copy short and Thai).
- Currency: **THB (฿)**.

## Pricing rules (authoritative — do not improvise)

```
oneWayKm    = routeDistanceMeters / 1000          // real road distance, driving-car
billableKm  = max(0, oneWayKm - FREE_RADIUS_KM)
distanceKm  = roundTrip ? billableKm * 2 : billableKm
price       = BASE_FARE + (distanceKm * PER_KM)
price       = applyRounding(price)                 // default: nearest 1 THB
```

Constants (keep in one config module, e.g. `src/config/pricing.ts`):

| Constant          | Value   | Meaning                                                   |
|-------------------|---------|-----------------------------------------------------------|
| `BASE_FARE`       | 100 THB | Fixed call-out fee, applied once per trip                 |
| `PER_KM`          | 12 THB  | Charged per km beyond the free radius                     |
| `FREE_RADIUS_KM`  | 0.5     | First 500 m from the start point is free                  |
| `MAX_SERVICE_KM`  | 30      | Hard service-area limit (see below)                       |
| `ROUND_TRIP`      | false   | **Default is one-way** ("price per trip, not round trip") |

Rules of behaviour:
- **Default is one-way.** Round-trip is an optional per-trip toggle that doubles
  only the distance portion (not the base fare — you only "call out" once).
- **Service-area cap:** if `oneWayKm > MAX_SERVICE_KM`, do **not** silently quote.
  Show "นอกพื้นที่ให้บริการ" (out of service area) and let the physio override
  manually if they choose. 30 km is measured from the chosen start point.
- The free radius and the service cap are both measured from whichever start
  point is selected (clinic / home / workplace / current GPS), not always the clinic.

## Start points (seed config)

Four origin options: three saved presets + live GPS. Seed coordinates:

```ts
export const START_POINTS = {
  clinic:    { label: "คลินิก (ซอยเรวดี 57)",        lat: 13.8562128, lng: 100.5038467 },
  home:      { label: "บ้าน (สุทธิสารฯ ห้วยขวาง)",    lat: 13.7895694, lng: 100.5852282 }, // APPROX — confirm pin
  workplace: { label: "ที่ทำงาน (ICS ตรงข้าม ICONSIAM)", lat: 13.7262704, lng: 100.5082479 },
};
```

- `clinic` = ยูแฮป คลินิกกายภาพบำบัด, 504 Rewadee Rd, Talat Khwan, Mueang Nonthaburi (verified listing).
- `workplace` = ICS, 168 Charoen Nakhon Rd, Khlong San (opposite ICONSIAM, verified).
- `home` is a **placeholder** at the nearby Sutthisan Winitchai 7-Eleven landmark.
  The user must fine-tune this pin to the actual address once. Make presets
  editable (Phase 2 settings screen) so this is a one-time fix in-app.
- Always offer **"ตำแหน่งปัจจุบัน" (current GPS)** via the browser Geolocation API.

## Routing & geocoding — OpenRouteService (free tier)

All map data comes from ORS (open-source, OSM-backed). Single free key.

- **Directions:** `POST https://api.openrouteservice.org/v2/directions/driving-car`
  → use `summary.distance` (metres). This is the road distance for pricing.
- **Geocoding (address → coords):** `GET /geocode/search` with
  `boundary.country=TH` and a `focus.point` near Bangkok/Nonthaburi for relevance.
- **Reverse geocoding (pin → label):** `GET /geocode/reverse`.
- Free Standard tier ≈ 2,000 directions requests/day, with a per-minute limit
  too. One physio will never approach this. Driving routes allowed up to 6,000 km.

### Geocoding accuracy caveat (important)
Pelias/OSM is unreliable for exact Thai house numbers. **The map pin-drop is the
reliability fallback, not a nice-to-have.** Flow: address search → show result on
map → physio confirms or drags the pin → reverse-geocode for the label → route
from that confirmed coordinate.

## Architecture

```
React PWA (phone)  →  Node/Express proxy  →  OpenRouteService
                       (holds ORS_API_KEY)
```

- **Frontend:** React + Vite + TypeScript, PWA (installable, caches config &
  last state for offline). Map via `react-leaflet` + OSM tiles.
- **Backend:** Node + Express + TypeScript. Thin proxy whose only job is to keep
  the ORS key server-side and expose `/api/geocode`, `/api/route`, `/api/quote`.
- **Persistence (Phase 2):** SQLite via `better-sqlite3` for trip history.
- **Deploy:** frontend → Vercel, backend → Render (matches existing Youhap stack).

## Environment variables

```
# backend/.env  (never commit)
ORS_API_KEY=...            # OpenRouteService Standard token
PORT=3000
# frontend
VITE_API_BASE_URL=...      # URL of the Express proxy
```

## Guardrails — do NOT

- **Never** put `ORS_API_KEY` in frontend code or in any committed file. It lives
  only in the backend env. The frontend always calls our proxy, never ORS directly.
- **Never** silently quote a trip beyond `MAX_SERVICE_KM` — flag it.
- **Never** charge the base fare twice on a round trip.
- **Never** block a quote on a failed network request: provide a **manual-km
  override** so the physio can still produce a price on bad signal.
- Geolocation and PWA install both require **HTTPS** — assume it in dev (Vite
  https) and prod.

## Conventions

- Money: integers of THB internally where possible; format as `฿1,234`.
- Distances: store metres from ORS, display km to 1 decimal.
- Keep all pricing logic in one pure, unit-tested function — it is the core of
  the app and must be trivially testable without the network.
