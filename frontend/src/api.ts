import { calculateQuote, type PricingConstants, type QuoteResult, type Settings } from '@youhap/shared';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '';

export interface LatLng {
  lat: number;
  lng: number;
}

export interface GeocodeFeature {
  label: string;
  lat: number;
  lng: number;
}

interface PeliasFeature {
  geometry: { coordinates: [number, number] }; // [lng, lat]
  properties: { label?: string; name?: string };
}

interface PeliasResponse {
  features: PeliasFeature[];
}

function toFeatures(data: PeliasResponse): GeocodeFeature[] {
  return (data.features ?? []).map((f) => ({
    label: f.properties.label ?? f.properties.name ?? '',
    lng: f.geometry.coordinates[0],
    lat: f.geometry.coordinates[1],
  }));
}

export async function geocodeSearch(text: string): Promise<GeocodeFeature[]> {
  const url = new URL('/api/geocode', API_BASE_URL);
  url.searchParams.set('text', text);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Geocode search failed: ${res.status}`);
  return toFeatures(await res.json());
}

export async function geocodeReverse(point: LatLng): Promise<string | null> {
  const url = new URL('/api/reverse', API_BASE_URL);
  url.searchParams.set('lat', String(point.lat));
  url.searchParams.set('lng', String(point.lng));
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Reverse geocode failed: ${res.status}`);
  const data: PeliasResponse = await res.json();
  return data.features?.[0]?.properties.label ?? null;
}

export interface QuoteApiResult extends QuoteResult {
  routeDistanceMeters: number;
}

export async function fetchQuote(params: {
  start: LatLng;
  end: LatLng;
  roundTrip: boolean;
}): Promise<QuoteApiResult> {
  const url = new URL('/api/quote', API_BASE_URL);
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  if (!res.ok) throw new Error(`Quote failed: ${res.status}`);
  return res.json();
}

/**
 * Computes a quote entirely client-side from a manually entered distance.
 * This is the offline fallback when the network/ORS is unavailable.
 */
export function quoteFromManualKm(params: {
  km: number;
  roundTrip: boolean;
  constants?: PricingConstants;
}): QuoteApiResult {
  const routeDistanceMeters = params.km * 1000;
  return {
    ...calculateQuote({ routeDistanceMeters, roundTrip: params.roundTrip, constants: params.constants }),
    routeDistanceMeters,
  };
}

export async function fetchSettings(): Promise<Settings> {
  const res = await fetch(new URL('/api/settings', API_BASE_URL));
  if (!res.ok) throw new Error(`Fetch settings failed: ${res.status}`);
  return res.json();
}

export async function saveSettings(settings: Partial<Settings>): Promise<Settings> {
  const res = await fetch(new URL('/api/settings', API_BASE_URL), {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(settings),
  });
  if (!res.ok) throw new Error(`Save settings failed: ${res.status}`);
  return res.json();
}

export interface Trip {
  id: number;
  createdAt: string;
  startLabel: string;
  startLat: number;
  startLng: number;
  destinationLabel: string | null;
  destinationLat: number;
  destinationLng: number;
  oneWayKm: number;
  roundTrip: boolean;
  price: number;
}

export type NewTrip = Omit<Trip, 'id' | 'createdAt'>;

export async function fetchTrips(limit = 50): Promise<Trip[]> {
  const url = new URL('/api/trips', API_BASE_URL);
  url.searchParams.set('limit', String(limit));
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Fetch trips failed: ${res.status}`);
  return res.json();
}

export async function saveTrip(trip: NewTrip): Promise<Trip> {
  const res = await fetch(new URL('/api/trips', API_BASE_URL), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(trip),
  });
  if (!res.ok) throw new Error(`Save trip failed: ${res.status}`);
  return res.json();
}
