import React, { useEffect, useRef, useState } from 'react';

export const Section: React.FC<{ title: string; right?: React.ReactNode; children: React.ReactNode; onTitle?: () => void }> = ({ title, right, children, onTitle }) => (
  <section className="ed-section">
    <header>
      <h3 onClick={onTitle} style={onTitle ? { cursor: 'pointer' } : undefined}>{title}</h3>
      {right}
    </header>
    <div className="ed-section-body">{children}</div>
  </section>
);

export const Row: React.FC<{ label: string; hint?: string; children: React.ReactNode; stack?: boolean }> = ({ label, hint, children, stack }) => (
  <label className={`ed-row ${stack ? 'stack' : ''}`}>
    <span className="ed-label">
      {label}
      {hint && <small>{hint}</small>}
    </span>
    <span className="ed-control">{children}</span>
  </label>
);

export const TextInput: React.FC<{ value: string; onChange: (v: string) => void; maxLength?: number; placeholder?: string }> = ({ value, onChange, maxLength, placeholder }) => (
  <span className="ed-text-wrap">
    <input className="ed-input" value={value} maxLength={maxLength ? maxLength * 2 : undefined} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
    {maxLength && <small className={`ed-count ${value.length > maxLength ? 'over' : ''}`}>{value.length}/{maxLength}</small>}
  </span>
);

export const TextArea: React.FC<{ value: string; onChange: (v: string) => void; rows?: number; placeholder?: string }> = ({ value, onChange, rows = 3, placeholder }) => (
  <textarea className="ed-input" rows={rows} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
);

export const NumberInput: React.FC<{ value: number; onChange: (v: number) => void; min?: number; max?: number; step?: number }> = ({ value, onChange, min, max, step = 1 }) => {
  const [raw, setRaw] = useState(String(value));
  useEffect(() => setRaw(String(value)), [value]);
  return (
    <input
      className="ed-input num"
      inputMode="decimal"
      value={raw}
      onChange={(e) => {
        setRaw(e.target.value);
        const n = Number(e.target.value);
        if (e.target.value.trim() !== '' && Number.isFinite(n)) onChange(Math.min(max ?? Infinity, Math.max(min ?? -Infinity, step >= 1 ? Math.round(n) : n)));
      }}
      onBlur={() => setRaw(String(value))}
    />
  );
};

export const Slider: React.FC<{ value: number; onChange: (v: number) => void; min: number; max: number; step: number; format?: (v: number) => string; onReset?: () => void }> = ({ value, onChange, min, max, step, format, onReset }) => (
  <span className="ed-slider">
    <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} style={{ '--pct': `${((value - min) / (max - min)) * 100}%` } as React.CSSProperties} />
    <output onDoubleClick={onReset}>{format ? format(value) : value.toFixed(2)}</output>
  </span>
);

export const Toggle: React.FC<{ value: boolean; onChange: (v: boolean) => void; label?: string }> = ({ value, onChange, label }) => (
  <button type="button" role="switch" aria-checked={value} aria-label={label} className={`ed-toggle ${value ? 'on' : ''}`} onClick={() => onChange(!value)}>
    <span />
  </button>
);

export const Select: React.FC<{ value: string; onChange: (v: string) => void; options: { value: string; label: string }[] }> = ({ value, onChange, options }) => (
  <select className="ed-input" value={value} onChange={(e) => onChange(e.target.value)}>
    {options.map((o) => (
      <option key={o.value} value={o.value}>
        {o.label}
      </option>
    ))}
  </select>
);

export const Segmented = <T extends string | number>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: { value: T; label: string }[] }) => (
  <span className="ed-seg" role="radiogroup">
    {options.map((o) => (
      <button key={String(o.value)} type="button" role="radio" aria-checked={o.value === value} className={o.value === value ? 'active' : ''} onClick={() => onChange(o.value)}>
        {o.label}
      </button>
    ))}
  </span>
);

export const ColorInput: React.FC<{ value: string; onChange: (v: string) => void; onReset?: () => void }> = ({ value, onChange, onReset }) => {
  const [hex, setHex] = useState(value);
  useEffect(() => setHex(value), [value]);
  return (
    <span className="ed-color">
      <input type="color" value={/^#[0-9a-f]{6}$/i.test(value) ? value : '#000000'} onChange={(e) => onChange(e.target.value.toUpperCase())} />
      <input
        className="ed-input"
        value={hex}
        onChange={(e) => {
          setHex(e.target.value);
          if (/^#[0-9a-f]{6}$/i.test(e.target.value)) onChange(e.target.value.toUpperCase());
        }}
      />
      {onReset && (
        <button type="button" className="ed-mini" onClick={onReset}>
          Reset
        </button>
      )}
    </span>
  );
};

export const Btn: React.FC<React.ButtonHTMLAttributes<HTMLButtonElement> & { tone?: 'primary' | 'danger' | 'ghost' }> = ({ tone, className, ...rest }) => (
  <button type="button" {...rest} className={`ed-btn ${tone ?? ''} ${className ?? ''}`} />
);

/** Two-tap confirmation for destructive actions (no blocking native dialogs). */
export const ConfirmBtn: React.FC<{ onConfirm: () => void; children: React.ReactNode; confirmLabel?: string; disabled?: boolean; tone?: 'danger' | 'ghost' }> = ({ onConfirm, children, confirmLabel = 'Tap again to confirm', disabled, tone = 'danger' }) => {
  const [armed, setArmed] = useState(false);
  const t = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(t.current), []);
  return (
    <Btn
      tone={tone}
      disabled={disabled}
      onClick={() => {
        if (armed) {
          setArmed(false);
          onConfirm();
        } else {
          setArmed(true);
          t.current = setTimeout(() => setArmed(false), 3000);
        }
      }}
    >
      {armed ? confirmLabel : children}
    </Btn>
  );
};

/** Hidden file input triggered by a button (works with the iPhone Photos / Files picker). */
export const FileButton: React.FC<{ accept: string; onFile: (f: File) => void; children: React.ReactNode; tone?: 'primary' | 'ghost' }> = ({ accept, onFile, children, tone }) => {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <>
      <Btn tone={tone} onClick={() => ref.current?.click()}>
        {children}
      </Btn>
      <input
        ref={ref}
        type="file"
        accept={accept}
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onFile(f);
          e.target.value = '';
        }}
      />
    </>
  );
};

export const Notice: React.FC<{ tone?: 'warn' | 'error' | 'info' | 'ok'; children: React.ReactNode }> = ({ tone = 'info', children }) => <div className={`ed-notice ${tone}`}>{children}</div>;
