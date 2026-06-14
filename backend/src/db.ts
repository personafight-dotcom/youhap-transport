import Database from 'better-sqlite3';
import path from 'node:path';
import { DEFAULT_SETTINGS, type Settings } from '@youhap/shared';

const DB_PATH = process.env.DB_PATH ?? path.join(process.cwd(), 'youhap.sqlite');

export const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');

db.exec(`
  CREATE TABLE IF NOT EXISTS trips (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    created_at TEXT NOT NULL,
    start_label TEXT NOT NULL,
    start_lat REAL NOT NULL,
    start_lng REAL NOT NULL,
    destination_label TEXT,
    destination_lat REAL NOT NULL,
    destination_lng REAL NOT NULL,
    one_way_km REAL NOT NULL,
    round_trip INTEGER NOT NULL,
    price INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS settings (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    data TEXT NOT NULL
  );
`);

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

interface TripRow {
  id: number;
  created_at: string;
  start_label: string;
  start_lat: number;
  start_lng: number;
  destination_label: string | null;
  destination_lat: number;
  destination_lng: number;
  one_way_km: number;
  round_trip: number;
  price: number;
}

function rowToTrip(row: TripRow): Trip {
  return {
    id: row.id,
    createdAt: row.created_at,
    startLabel: row.start_label,
    startLat: row.start_lat,
    startLng: row.start_lng,
    destinationLabel: row.destination_label,
    destinationLat: row.destination_lat,
    destinationLng: row.destination_lng,
    oneWayKm: row.one_way_km,
    roundTrip: Boolean(row.round_trip),
    price: row.price,
  };
}

export interface NewTrip {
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

export function insertTrip(trip: NewTrip): Trip {
  const stmt = db.prepare(`
    INSERT INTO trips (
      created_at, start_label, start_lat, start_lng,
      destination_label, destination_lat, destination_lng,
      one_way_km, round_trip, price
    ) VALUES (@createdAt, @startLabel, @startLat, @startLng, @destinationLabel, @destinationLat, @destinationLng, @oneWayKm, @roundTrip, @price)
  `);
  const createdAt = new Date().toISOString();
  const result = stmt.run({ ...trip, createdAt, roundTrip: trip.roundTrip ? 1 : 0 });
  return rowToTrip(db.prepare('SELECT * FROM trips WHERE id = ?').get(result.lastInsertRowid) as TripRow);
}

export function listTrips(limit = 50): Trip[] {
  const rows = db.prepare('SELECT * FROM trips ORDER BY id DESC LIMIT ?').all(limit) as TripRow[];
  return rows.map(rowToTrip);
}

export function getSettings(): Settings {
  const row = db.prepare('SELECT data FROM settings WHERE id = 1').get() as { data: string } | undefined;
  if (!row) return DEFAULT_SETTINGS;
  const saved = JSON.parse(row.data) as Partial<Settings>;
  return {
    pricing: { ...DEFAULT_SETTINGS.pricing, ...saved.pricing },
    startPoints: { ...DEFAULT_SETTINGS.startPoints, ...saved.startPoints },
  };
}

export function saveSettings(settings: Settings): Settings {
  const merged = getSettings();
  const next: Settings = {
    pricing: { ...merged.pricing, ...settings.pricing },
    startPoints: { ...merged.startPoints, ...settings.startPoints },
  };
  db.prepare('INSERT INTO settings (id, data) VALUES (1, ?) ON CONFLICT(id) DO UPDATE SET data = excluded.data')
    .run(JSON.stringify(next));
  return next;
}
