import { useState } from 'react';
import type { QuoteApiResult } from '../api';

function formatTHB(amount: number): string {
  return `฿${amount.toLocaleString('en-US')}`;
}

interface Props {
  quote: QuoteApiResult;
  overrideOutOfArea: boolean;
  onOverrideOutOfArea: () => void;
  onSave?: () => Promise<void>;
  shareText?: string;
}

export function ResultCard({ quote, overrideOutOfArea, onOverrideOutOfArea, onSave, shareText }: Props) {
  const blocked = quote.outOfServiceArea && !overrideOutOfArea;
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [copied, setCopied] = useState(false);

  async function handleSave() {
    if (!onSave) return;
    setSaveState('saving');
    try {
      await onSave();
      setSaveState('saved');
    } catch {
      setSaveState('error');
    }
  }

  async function handleCopy() {
    if (!shareText) return;
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API unavailable; nothing more we can do.
    }
  }

  return (
    <div className="result-card">
      <p className="result-distance">ระยะทาง {quote.oneWayKm.toFixed(1)} กม. (เที่ยวเดียว)</p>

      {quote.outOfServiceArea && (
        <div className="warning">
          <p>⚠️ นอกพื้นที่ให้บริการ (เกิน 30 กม.)</p>
          {!overrideOutOfArea && (
            <button type="button" onClick={onOverrideOutOfArea}>
              ยืนยันราคาต่อ (override)
            </button>
          )}
        </div>
      )}

      {!blocked && (
        <>
          <div className="result-breakdown">
            <div>
              <span>ค่าเรียก (เหมา)</span>
              <span>{formatTHB(quote.baseFare)}</span>
            </div>
            <div>
              <span>
                ระยะคิดเงิน {quote.distanceKm.toFixed(1)} กม. × {formatTHB(quote.perKm)}
              </span>
              <span>{formatTHB(Math.round(quote.distanceKm * quote.perKm))}</span>
            </div>
          </div>
          <p className="result-price">{formatTHB(quote.price)}</p>

          <div className="result-actions">
            {onSave && (
              <button type="button" onClick={handleSave} disabled={saveState === 'saving'}>
                {saveState === 'saved' ? 'บันทึกแล้ว ✓' : saveState === 'error' ? 'บันทึกไม่สำเร็จ' : 'บันทึกประวัติ'}
              </button>
            )}
            {shareText && (
              <button type="button" onClick={handleCopy}>
                {copied ? 'คัดลอกแล้ว ✓' : 'คัดลอกข้อความ'}
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
