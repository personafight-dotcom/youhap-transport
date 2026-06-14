import { useState } from 'react';
import type { Settings, StartPointKey } from '@youhap/shared';
import { saveSettings } from '../api';

interface Props {
  settings: Settings;
  onSaved: (settings: Settings) => void;
}

const START_POINT_KEYS: StartPointKey[] = ['clinic', 'home', 'workplace'];

export function SettingsScreen({ settings, onSaved }: Props) {
  const [form, setForm] = useState(settings);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedMessage, setSavedMessage] = useState(false);

  function updatePricing(key: keyof Settings['pricing'], value: string) {
    const num = Number(value);
    setForm((f) => ({ ...f, pricing: { ...f.pricing, [key]: Number.isNaN(num) ? 0 : num } }));
  }

  function updateStartPoint(key: StartPointKey, field: 'label' | 'lat' | 'lng', value: string) {
    setForm((f) => ({
      ...f,
      startPoints: {
        ...f.startPoints,
        [key]: {
          ...f.startPoints[key],
          [field]: field === 'label' ? value : Number(value) || 0,
        },
      },
    }));
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSavedMessage(false);
    try {
      const updated = await saveSettings(form);
      onSaved(updated);
      setSavedMessage(true);
    } catch {
      setError('บันทึกไม่สำเร็จ — ตรวจสอบการเชื่อมต่อ');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="settings" onSubmit={handleSave}>
      <h2>ตั้งค่าราคา</h2>
      <div className="field">
        <label className="field-label">ค่าเรียก (เหมา) บาท</label>
        <input type="number" min="0" value={form.pricing.baseFare} onChange={(e) => updatePricing('baseFare', e.target.value)} />
      </div>
      <div className="field">
        <label className="field-label">ราคาต่อกิโลเมตร บาท</label>
        <input type="number" min="0" value={form.pricing.perKm} onChange={(e) => updatePricing('perKm', e.target.value)} />
      </div>
      <div className="field">
        <label className="field-label">รัศมีฟรี (กม.)</label>
        <input
          type="number"
          min="0"
          step="0.1"
          value={form.pricing.freeRadiusKm}
          onChange={(e) => updatePricing('freeRadiusKm', e.target.value)}
        />
      </div>
      <div className="field">
        <label className="field-label">ระยะให้บริการสูงสุด (กม.)</label>
        <input
          type="number"
          min="0"
          value={form.pricing.maxServiceKm}
          onChange={(e) => updatePricing('maxServiceKm', e.target.value)}
        />
      </div>

      <h2>จุดเริ่มต้น</h2>
      {START_POINT_KEYS.map((key) => (
        <fieldset key={key} className="start-point-fieldset">
          <legend>{form.startPoints[key].label}</legend>
          <div className="field">
            <label className="field-label">ชื่อ</label>
            <input type="text" value={form.startPoints[key].label} onChange={(e) => updateStartPoint(key, 'label', e.target.value)} />
          </div>
          <div className="field-row-2">
            <div className="field">
              <label className="field-label">Lat</label>
              <input
                type="number"
                step="0.0000001"
                value={form.startPoints[key].lat}
                onChange={(e) => updateStartPoint(key, 'lat', e.target.value)}
              />
            </div>
            <div className="field">
              <label className="field-label">Lng</label>
              <input
                type="number"
                step="0.0000001"
                value={form.startPoints[key].lng}
                onChange={(e) => updateStartPoint(key, 'lng', e.target.value)}
              />
            </div>
          </div>
        </fieldset>
      ))}

      {error && <p className="hint error">{error}</p>}
      {savedMessage && <p className="hint">บันทึกแล้ว</p>}
      <button type="submit" disabled={saving} className="primary-button">
        {saving ? 'กำลังบันทึก...' : 'บันทึก'}
      </button>
    </form>
  );
}
