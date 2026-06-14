# PLAN.md — Build Roadmap

Phased plan for the Youhap home-visit transport calculator. Each phase ends in
something usable. Check items off as you go. See `CLAUDE.md` for domain rules.

---

## Phase 0 — Setup (do once)

- [ ] Create ORS account at openrouteservice.org → Dev dashboard → request a free
      **Standard** token. Put it in `backend/.env` as `ORS_API_KEY`. (user action)
- [x] Scaffold monorepo: `frontend/` (Vite + React + TS) and `backend/`
      (Express + TS). Shared `pricing` logic in a place both can import, or
      duplicate the pure function with a shared test.
- [x] Add `.gitignore` (node_modules, `.env`, dist, `*.sqlite`).
- [x] Confirm HTTPS works in dev (Vite `server.https`) so Geolocation + PWA work.
      (via `@vitejs/plugin-basic-ssl`)

**Done when:** both apps boot locally and the backend can hit ORS with the key.

---

## Phase 1 — MVP calculator (the core, no database)

The whole quote flow, end to end, on a phone.

- [x] **Pricing module** — pure function implementing the formula in `CLAUDE.md`
      (free radius, base fare, per-km, round-trip toggle, service-area cap).
      Write unit tests first: 0.4 km → ฿100; 5 km one-way → ฿100 + 4.5×12 = ฿154;
      5 km round-trip → ฿100 + 9×12 = ฿208; 31 km → out of service area.
- [x] **Backend proxy** — `/api/route` (calls ORS directions, returns metres),
      `/api/geocode` (search, `boundary.country=TH`), `/api/reverse` (pin→label).
      Key stays server-side.
- [x] **Start-point selector** — clinic / home / workplace presets (seed coords
      from `CLAUDE.md`) + "current GPS" via Geolocation.
- [x] **Destination input** — address search box → results → show on Leaflet map
      → confirm/drag pin → reverse-geocode label.
- [x] **Round-trip toggle** (default off).
- [x] **Result card** — distance (km, 1 dp), the price breakdown
      (base + distance), and an out-of-area state when over 30 km.
- [x] **Manual-km override** — fallback field so a quote works on bad signal
      (computed client-side, fully offline).
- [x] **PWA shell** — installable, caches app + last config (via `vite-plugin-pwa`).

**Done when:** physio picks a start point, finds a patient address, and gets a
correct price on their phone — including graceful behaviour offline and out-of-area.

---

## Phase 2 — Persistence & settings

- [x] **SQLite** (`better-sqlite3`) on the backend; `trips` table
      (timestamp, start point, destination label + coords, km, round-trip, price).
- [x] **Save quote** button → writes a trip; **history** list to review past trips.
- [x] **Settings screen** — edit pricing constants (base fare, per-km, free
      radius, service cap) and **edit the saved start-point pins** (this is how
      the user corrects the placeholder home location).
- [x] **Copy / share** the quote as text (for LINE/SMS to the patient).

**Done when:** pricing and start points are editable in-app and trips are logged.

---

## Phase 3 — Optional reach (only if wanted)

- [ ] **Multi-stop chaining** — sequence several visits from current GPS, price
      each leg (this is why live-GPS start was requested).
- [ ] **Surcharges** — optional toll / parking add-ons.
- [ ] **Receipt** — simple printable/PDF quote with clinic branding.
- [ ] **Youhap integration** — fold into the existing stack or expose the quote
      to น้องแพท's LINE OA booking flow.

---

## Tech decisions (locked)

- Routing/geocoding: **OpenRouteService**, free Standard tier, proxied.
- Map UI: **Leaflet + OSM tiles** (swap to MapTiler/Stadia free key later if desired).
- Frontend **Vercel**, backend **Render**, store **SQLite** — consistent with the
  existing Youhap stack.

## First thing to build

The pure pricing function with its tests. It's the heart of the app, has zero
dependencies, and locks the business rules before any UI or network code exists.
