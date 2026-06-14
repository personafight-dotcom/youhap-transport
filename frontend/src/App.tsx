import { useEffect, useState } from 'react';
import { DEFAULT_SETTINGS, type Settings } from '@youhap/shared';
import { StartPointSelector, type StartChoice } from './components/StartPointSelector';
import { DestinationPicker } from './components/DestinationPicker';
import { ResultCard } from './components/ResultCard';
import { ManualKmOverride } from './components/ManualKmOverride';
import { SettingsScreen } from './components/SettingsScreen';
import { HistoryScreen } from './components/HistoryScreen';
import { fetchQuote, fetchSettings, quoteFromManualKm, saveTrip, type LatLng, type QuoteApiResult } from './api';
import './App.css';

type Tab = 'calculator' | 'history' | 'settings';

function App() {
  const [tab, setTab] = useState<Tab>('calculator');
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);

  const [startChoice, setStartChoice] = useState<StartChoice>('clinic');
  const [gpsPoint, setGpsPoint] = useState<LatLng | null>(null);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [gpsLoading, setGpsLoading] = useState(false);

  const [destination, setDestination] = useState<LatLng | null>(null);
  const [destinationLabel, setDestinationLabel] = useState<string | null>(null);

  const [roundTrip, setRoundTrip] = useState(false);
  const [overrideOutOfArea, setOverrideOutOfArea] = useState(false);
  const [manualKm, setManualKm] = useState('');

  const [quote, setQuote] = useState<QuoteApiResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [quoteError, setQuoteError] = useState<string | null>(null);

  // Load saved settings (pricing constants + start-point pins) on first load.
  useEffect(() => {
    fetchSettings()
      .then(setSettings)
      .catch(() => {
        // Backend unreachable; fall back to the built-in defaults from CLAUDE.md.
      });
  }, []);

  const startPointKey = startChoice === 'gps' ? null : startChoice;
  const startPoint: LatLng | null =
    startChoice === 'gps' ? gpsPoint : { lat: settings.startPoints[startChoice].lat, lng: settings.startPoints[startChoice].lng };
  const startLabel = startChoice === 'gps' ? 'ตำแหน่งปัจจุบัน' : settings.startPoints[startChoice].label;

  // Request GPS location when the user picks "current location".
  useEffect(() => {
    if (startChoice !== 'gps') return;
    if (!('geolocation' in navigator)) {
      setGpsError('เบราว์เซอร์นี้ไม่รองรับ GPS');
      return;
    }
    setGpsLoading(true);
    setGpsError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsPoint({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setGpsLoading(false);
      },
      () => {
        setGpsError('ไม่สามารถเข้าถึงตำแหน่งได้ — กรุณาอนุญาต GPS หรือใส่ระยะทางด้วยตนเอง');
        setGpsLoading(false);
      },
    );
  }, [startChoice]);

  // Reset the out-of-area override and manual entry whenever inputs change.
  useEffect(() => {
    setOverrideOutOfArea(false);
  }, [startPoint?.lat, startPoint?.lng, destination?.lat, destination?.lng]);

  // Fetch a quote whenever start, destination, or round-trip changes.
  useEffect(() => {
    if (!startPoint || !destination) {
      setQuote(null);
      setQuoteError(null);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setQuoteError(null);
    fetchQuote({ start: startPoint, end: destination, roundTrip })
      .then((result) => {
        if (!cancelled) setQuote(result);
      })
      .catch(() => {
        if (!cancelled) {
          setQuote(null);
          setQuoteError('เครือข่ายมีปัญหา — ใส่ระยะทางด้วยตนเองด้านล่าง');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [startPoint?.lat, startPoint?.lng, destination?.lat, destination?.lng, roundTrip]);

  // Manual-km override produces a quote entirely client-side (offline fallback).
  const manualKmValue = Number(manualKm);
  const manualQuote =
    manualKm.trim() && !Number.isNaN(manualKmValue) && manualKmValue >= 0
      ? quoteFromManualKm({ km: manualKmValue, roundTrip, constants: settings.pricing })
      : null;

  const activeQuote = quote ?? manualQuote;

  const shareText = activeQuote
    ? [
        `Youhap คำนวณค่าเดินทาง`,
        `จาก: ${startLabel}`,
        destinationLabel ? `ไปยัง: ${destinationLabel}` : null,
        `ระยะทาง: ${activeQuote.oneWayKm.toFixed(1)} กม. ${roundTrip ? '(ไป-กลับ)' : '(เที่ยวเดียว)'}`,
        activeQuote.outOfServiceArea ? `⚠️ นอกพื้นที่ให้บริการ` : null,
        `ค่าเดินทาง: ฿${activeQuote.price.toLocaleString('en-US')}`,
      ]
        .filter(Boolean)
        .join('\n')
    : undefined;

  async function handleSaveTrip() {
    if (!activeQuote || !startPoint || !destination) return;
    await saveTrip({
      startLabel,
      startLat: startPoint.lat,
      startLng: startPoint.lng,
      destinationLabel,
      destinationLat: destination.lat,
      destinationLng: destination.lng,
      oneWayKm: activeQuote.oneWayKm,
      roundTrip,
      price: activeQuote.price,
    });
  }

  return (
    <div className="app">
      <header className="app-header">
        <h1>Youhap คำนวณค่าเดินทาง</h1>
        <nav className="app-nav">
          <button type="button" className={tab === 'calculator' ? 'active' : ''} onClick={() => setTab('calculator')}>
            คำนวณ
          </button>
          <button type="button" className={tab === 'history' ? 'active' : ''} onClick={() => setTab('history')}>
            ประวัติ
          </button>
          <button type="button" className={tab === 'settings' ? 'active' : ''} onClick={() => setTab('settings')}>
            ตั้งค่า
          </button>
        </nav>
      </header>

      <main className="app-main">
        {tab === 'calculator' && (
          <>
            <StartPointSelector
              value={startChoice}
              onChange={setStartChoice}
              startPoints={settings.startPoints}
              gpsPoint={gpsPoint}
              gpsError={gpsError}
              gpsLoading={gpsLoading}
            />

            <DestinationPicker
              point={destination}
              label={destinationLabel}
              onChange={(p, l) => {
                setDestination(p);
                setDestinationLabel(l);
              }}
            />

            <div className="field field-row">
              <label className="field-label" htmlFor="round-trip">
                ไป-กลับ (Round trip)
              </label>
              <input
                id="round-trip"
                type="checkbox"
                checked={roundTrip}
                onChange={(e) => setRoundTrip(e.target.checked)}
              />
            </div>

            {loading && <p className="hint">กำลังคำนวณระยะทาง...</p>}
            {quoteError && <p className="hint error">{quoteError}</p>}

            <ManualKmOverride value={manualKm} onChange={setManualKm} />

            {activeQuote && (
              <ResultCard
                quote={activeQuote}
                overrideOutOfArea={overrideOutOfArea}
                onOverrideOutOfArea={() => setOverrideOutOfArea(true)}
                onSave={startPointKey || gpsPoint ? handleSaveTrip : undefined}
                shareText={shareText}
              />
            )}
          </>
        )}

        {tab === 'history' && <HistoryScreen />}

        {tab === 'settings' && <SettingsScreen settings={settings} onSaved={setSettings} />}
      </main>
    </div>
  );
}

export default App;
