interface Props {
  value: string;
  onChange: (value: string) => void;
}

export function ManualKmOverride({ value, onChange }: Props) {
  return (
    <div className="field">
      <label className="field-label">ระยะทางด้วยตนเอง (กม.) — ใช้เมื่อสัญญาณไม่ดี</label>
      <input
        type="number"
        inputMode="decimal"
        min="0"
        step="0.1"
        placeholder="เช่น 5.2"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}
