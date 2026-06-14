const ORS_BASE_URL = 'https://api.openrouteservice.org';

// Focus point near Bangkok/Nonthaburi, used to bias geocoding relevance.
const BANGKOK_FOCUS = { lat: 13.7563, lng: 100.5018 };

function apiKey(): string {
  const key = process.env.ORS_API_KEY;
  if (!key) {
    throw new Error('ORS_API_KEY is not configured on the server');
  }
  return key;
}

export interface LatLng {
  lat: number;
  lng: number;
}

/** Calls ORS directions (driving-car) and returns the route distance in metres. */
export async function fetchRouteDistanceMeters(start: LatLng, end: LatLng): Promise<number> {
  const res = await fetch(`${ORS_BASE_URL}/v2/directions/driving-car`, {
    method: 'POST',
    headers: {
      Authorization: apiKey(),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      coordinates: [
        [start.lng, start.lat],
        [end.lng, end.lat],
      ],
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`ORS directions failed (${res.status}): ${text}`);
  }

  const data = await res.json();
  const distance = data?.routes?.[0]?.summary?.distance;
  if (typeof distance !== 'number') {
    throw new Error('ORS directions response missing summary.distance');
  }
  return distance;
}

/** Address search, biased to Thailand and the Bangkok area. */
export async function geocodeSearch(text: string) {
  const url = new URL(`${ORS_BASE_URL}/geocode/search`);
  url.searchParams.set('api_key', apiKey());
  url.searchParams.set('text', text);
  url.searchParams.set('boundary.country', 'TH');
  url.searchParams.set('focus.point.lat', String(BANGKOK_FOCUS.lat));
  url.searchParams.set('focus.point.lon', String(BANGKOK_FOCUS.lng));

  const res = await fetch(url);
  if (!res.ok) {
    const text2 = await res.text();
    throw new Error(`ORS geocode search failed (${res.status}): ${text2}`);
  }
  return res.json();
}

/** Reverse geocode a pin (lat/lng) to a human-readable label. */
export async function geocodeReverse(point: LatLng) {
  const url = new URL(`${ORS_BASE_URL}/geocode/reverse`);
  url.searchParams.set('api_key', apiKey());
  url.searchParams.set('point.lat', String(point.lat));
  url.searchParams.set('point.lon', String(point.lng));
  url.searchParams.set('boundary.country', 'TH');

  const res = await fetch(url);
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`ORS geocode reverse failed (${res.status}): ${text}`);
  }
  return res.json();
}
