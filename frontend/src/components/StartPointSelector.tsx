import type { StartPoint, StartPointKey } from '@youhap/shared';
import type { LatLng } from '../api';

export type StartChoice = StartPointKey | 'gps';

interface Props {
  value: StartChoice;
  onChange: (choice: StartChoice) => void;
  startPoints: Record<StartPointKey, StartPoint>;
  gpsPoint: LatLng | null;
  gpsError: string | null;
  gpsLoading: boolean;
}

export function StartPointSelector({ value, onChange, startPoints, gpsPoint, gpsError, gpsLoading }: Props) {
  return (
    <div className="field">
      <label className="field-label">เริ่มเดินทางจาก</label>
      <div className="choice-grid">
        {(Object.keys(startPoints) as StartPointKey[]).map((key) => (
          <button
            key={key}
            type="button"
            className={`choice ${value === key ? 'choice--active' : ''}`}
            onClick={() => onChange(key)}
          >
            {startPoints[key].label}
          </button>
        ))}
        <button
          type="button"
          className={`choice ${value === 'gps' ? 'choice--active' : ''}`}
          onClick={() => onChange('gps')}
        >
          📍 ตำแหน่งปัจจุบัน
        </button>
      </div>
      {value === 'gps' && (
        <p className="hint">
          {gpsLoading && 'กำลังหาตำแหน่ง...'}
          {gpsError && <span className="error">{gpsError}</span>}
          {gpsPoint && !gpsLoading && `พิกัด: ${gpsPoint.lat.toFixed(5)}, ${gpsPoint.lng.toFixed(5)}`}
        </p>
      )}
    </div>
  );
}
