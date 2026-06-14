import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { calculateQuote, type Settings } from '@youhap/shared';
import { fetchRouteDistanceMeters, geocodeSearch, geocodeReverse, type LatLng } from './ors.js';
import { getSettings, saveSettings, insertTrip, listTrips, type NewTrip } from './db.js';

const app = express();
app.use(cors());
app.use(express.json());

const PORT = Number(process.env.PORT) || 3000;

function isLatLng(value: unknown): value is LatLng {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as LatLng).lat === 'number' &&
    typeof (value as LatLng).lng === 'number'
  );
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

// GET /api/geocode?text=...  -> address search results (boundary.country=TH)
app.get('/api/geocode', async (req, res) => {
  const text = req.query.text;
  if (typeof text !== 'string' || !text.trim()) {
    return res.status(400).json({ error: 'Query parameter "text" is required' });
  }
  try {
    const data = await geocodeSearch(text);
    res.json(data);
  } catch (err) {
    res.status(502).json({ error: (err as Error).message });
  }
});

// GET /api/reverse?lat=...&lng=...  -> human-readable label for a pin
app.get('/api/reverse', async (req, res) => {
  const lat = Number(req.query.lat);
  const lng = Number(req.query.lng);
  if (Number.isNaN(lat) || Number.isNaN(lng)) {
    return res.status(400).json({ error: 'Query parameters "lat" and "lng" are required numbers' });
  }
  try {
    const data = await geocodeReverse({ lat, lng });
    res.json(data);
  } catch (err) {
    res.status(502).json({ error: (err as Error).message });
  }
});

// POST /api/route { start: {lat,lng}, end: {lat,lng} } -> { distanceMeters }
app.post('/api/route', async (req, res) => {
  const { start, end } = req.body ?? {};
  if (!isLatLng(start) || !isLatLng(end)) {
    return res.status(400).json({ error: 'Body must include "start" and "end" as {lat, lng}' });
  }
  try {
    const distanceMeters = await fetchRouteDistanceMeters(start, end);
    res.json({ distanceMeters });
  } catch (err) {
    res.status(502).json({ error: (err as Error).message });
  }
});

// POST /api/quote
// Either { routeDistanceMeters, roundTrip? } for a direct quote (manual-km override),
// or { start, end, roundTrip? } to fetch the route and quote it in one call.
app.post('/api/quote', async (req, res) => {
  const { start, end, routeDistanceMeters, roundTrip } = req.body ?? {};

  try {
    let distanceMeters: number;

    if (typeof routeDistanceMeters === 'number') {
      distanceMeters = routeDistanceMeters;
    } else if (isLatLng(start) && isLatLng(end)) {
      distanceMeters = await fetchRouteDistanceMeters(start, end);
    } else {
      return res
        .status(400)
        .json({ error: 'Body must include "routeDistanceMeters", or "start" and "end" as {lat, lng}' });
    }

    const settings = getSettings();
    const quote = calculateQuote({
      routeDistanceMeters: distanceMeters,
      roundTrip: Boolean(roundTrip),
      constants: settings.pricing,
    });
    res.json({ ...quote, routeDistanceMeters: distanceMeters });
  } catch (err) {
    res.status(502).json({ error: (err as Error).message });
  }
});

// GET /api/settings -> pricing constants + start-point pins (merged with defaults)
app.get('/api/settings', (_req, res) => {
  res.json(getSettings());
});

// PUT /api/settings { pricing?, startPoints? } -> partial update, merged with existing settings
app.put('/api/settings', (req, res) => {
  const body = (req.body ?? {}) as Partial<Settings>;
  res.json(saveSettings(body as Settings));
});

// GET /api/trips?limit=50 -> recent trip history, most recent first
app.get('/api/trips', (req, res) => {
  const limit = Number(req.query.limit) || 50;
  res.json(listTrips(limit));
});

// POST /api/trips -> save a quoted trip
app.post('/api/trips', (req, res) => {
  const body = req.body ?? {};
  const required = ['startLabel', 'startLat', 'startLng', 'destinationLat', 'destinationLng', 'oneWayKm', 'price'];
  for (const key of required) {
    if (body[key] === undefined) {
      return res.status(400).json({ error: `Missing field "${key}"` });
    }
  }
  const trip: NewTrip = {
    startLabel: body.startLabel,
    startLat: body.startLat,
    startLng: body.startLng,
    destinationLabel: body.destinationLabel ?? null,
    destinationLat: body.destinationLat,
    destinationLng: body.destinationLng,
    oneWayKm: body.oneWayKm,
    roundTrip: Boolean(body.roundTrip),
    price: body.price,
  };
  res.status(201).json(insertTrip(trip));
});

app.listen(PORT, () => {
  console.log(`Youhap backend listening on port ${PORT}`);
});
