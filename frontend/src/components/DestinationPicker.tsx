import { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { geocodeSearch, geocodeReverse, type GeocodeFeature, type LatLng } from '../api';

// Default marker icon assets don't bundle correctly with Vite; point at CDN copies.
const markerIcon = new L.Icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

const BANGKOK_CENTER: LatLng = { lat: 13.7563, lng: 100.5018 };

interface Props {
  point: LatLng | null;
  label: string | null;
  onChange: (point: LatLng, label: string | null) => void;
}

function RecenterOnPoint({ point }: { point: LatLng | null }) {
  const map = useMap();
  useEffect(() => {
    if (point) {
      map.setView([point.lat, point.lng]);
    }
  }, [point?.lat, point?.lng, map]);
  return null;
}

function ClickHandler({ onClick }: { onClick: (point: LatLng) => void }) {
  useMapEvents({
    click(e) {
      onClick({ lat: e.latlng.lat, lng: e.latlng.lng });
    },
  });
  return null;
}

export function DestinationPicker({ point, label, onChange }: Props) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<GeocodeFeature[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    if (!query.trim()) return;
    setSearching(true);
    setSearchError(null);
    try {
      const features = await geocodeSearch(query);
      setResults(features);
      if (features.length === 0) {
        setSearchError('ไม่พบสถานที่ ลองปักหมุดบนแผนที่โดยตรง');
      }
    } catch {
      setSearchError('ค้นหาไม่สำเร็จ (เครือข่ายมีปัญหา) — ลองปักหมุดบนแผนที่');
    } finally {
      setSearching(false);
    }
  }

  async function selectResult(feature: GeocodeFeature) {
    const p = { lat: feature.lat, lng: feature.lng };
    onChange(p, feature.label);
    setResults([]);
    setQuery(feature.label);
  }

  async function handlePinDrop(p: LatLng) {
    onChange(p, null);
    try {
      const reverseLabel = await geocodeReverse(p);
      onChange(p, reverseLabel);
    } catch {
      // Reverse geocode failed; keep the coordinate without a label.
    }
  }

  const mapCenter = point ?? BANGKOK_CENTER;

  return (
    <div className="field">
      <label className="field-label">ตำแหน่งผู้ป่วย</label>
      <form className="search-row" onSubmit={handleSearch}>
        <input
          type="text"
          placeholder="ค้นหาที่อยู่..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <button type="submit" disabled={searching}>
          ค้นหา
        </button>
      </form>
      {searchError && <p className="hint error">{searchError}</p>}
      {results.length > 0 && (
        <ul className="result-list">
          {results.map((f, i) => (
            <li key={i}>
              <button type="button" onClick={() => selectResult(f)}>
                {f.label}
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="map-wrap">
        <MapContainer center={[mapCenter.lat, mapCenter.lng]} zoom={13} style={{ height: 220, width: '100%' }}>
          <TileLayer
            attribution='&copy; OpenStreetMap contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <ClickHandler onClick={handlePinDrop} />
          <RecenterOnPoint point={point} />
          {point && <Marker position={[point.lat, point.lng]} icon={markerIcon} />}
        </MapContainer>
      </div>
      <p className="hint">
        {point
          ? `${label ?? 'ตำแหน่งที่เลือก'} (${point.lat.toFixed(5)}, ${point.lng.toFixed(5)})`
          : 'ค้นหาที่อยู่ หรือแตะบนแผนที่เพื่อปักหมุด'}
      </p>
    </div>
  );
}
