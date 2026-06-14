import { useEffect, useState } from 'react';
import { fetchTrips, type Trip } from '../api';

function formatTHB(amount: number): string {
  return `฿${amount.toLocaleString('en-US')}`;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleString('th-TH', { dateStyle: 'short', timeStyle: 'short' });
}

export function HistoryScreen() {
  const [trips, setTrips] = useState<Trip[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchTrips()
      .then(setTrips)
      .catch(() => setError('โหลดประวัติไม่สำเร็จ — ตรวจสอบการเชื่อมต่อ'));
  }, []);

  return (
    <div className="history">
      <h2>ประวัติการเดินทาง</h2>
      {error && <p className="hint error">{error}</p>}
      {trips === null && !error && <p className="hint">กำลังโหลด...</p>}
      {trips?.length === 0 && <p className="hint">ยังไม่มีประวัติ</p>}
      <ul className="history-list">
        {trips?.map((trip) => (
          <li key={trip.id} className="history-item">
            <div className="history-item-row">
              <span>{trip.destinationLabel ?? `${trip.destinationLat.toFixed(5)}, ${trip.destinationLng.toFixed(5)}`}</span>
              <strong>{formatTHB(trip.price)}</strong>
            </div>
            <div className="history-item-meta">
              <span>{formatDate(trip.createdAt)}</span>
              <span>
                {trip.oneWayKm.toFixed(1)} กม. {trip.roundTrip ? '(ไป-กลับ)' : '(เที่ยวเดียว)'}
              </span>
            </div>
            <div className="history-item-meta">จาก: {trip.startLabel}</div>
          </li>
        ))}
      </ul>
    </div>
  );
}
