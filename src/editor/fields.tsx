import React, { useState } from 'react';
import type { Field } from '../engine/templates';
import { getPath, setPath } from '../engine/templates';
import type { TextStyle } from '../engine/textStyle';
import { displaySrc, type AssetLib } from './useAssets';
import { Btn, ColorInput, FileButton, Notice, NumberInput, Row, Segmented, Select, Slider, TextArea, TextInput, Toggle } from './ui';

export type Ctx = {
  value: unknown;
  defaults: unknown;
  set: (path: string, v: unknown, key?: string) => void;
  lib: AssetLib;
};

/** Image slot: preview + pick from the shared library / upload from iPhone Photos or Files. */
export const ImageField: React.FC<{ label: string; value: string | null; fallback: string | null; onChange: (v: string | null) => void; lib: AssetLib }> = ({ label, value, fallback, onChange, lib }) => {
  const [open, setOpen] = useState(false);
  const [err, setErr] = useState('');
  const src = displaySrc(value, lib.urls);
  const images = lib.assets.filter((a) => a.type.startsWith('image/'));
  return (
    <div className="ed-image">
      <div className="ed-image-row">
        <div className="ed-thumb checker">{src ? <img src={src} alt="" /> : <span>None</span>}</div>
        <div className="ed-image-meta">
          <strong>{label}</strong>
          <small>{value?.startsWith('asset:') ? lib.assets.find((a) => a.id === value.slice(6))?.name ?? 'Missing upload' : value ? 'Official / built-in' : 'Not set'}</small>
          <span className="ed-actions">
            <Btn onClick={() => setOpen((o) => !o)}>{open ? 'Close' : 'Replace'}</Btn>
            {value !== fallback && <Btn tone="ghost" onClick={() => onChange(fallback)}>Default</Btn>}
          </span>
        </div>
      </div>
      {open && (
        <div className="ed-picker">
          <FileButton
            accept="image/png,image/jpeg,image/webp,image/svg+xml,image/gif"
            tone="primary"
            onFile={async (f) => {
              try {
                setErr('');
                const id = await lib.add(f, 'image');
                onChange(`asset:${id}`);
                setOpen(false);
              } catch (e) {
                setErr((e as Error).message);
              }
            }}
          >
            Upload from iPhone…
          </FileButton>
          {err && <Notice tone="error">{err}</Notice>}
          {images.length > 0 && <small className="ed-muted">Or pick from your library</small>}
          <div className="ed-grid">
            {images.map((a) => (
              <button key={a.id} className={`ed-thumb checker ${value === `asset:${a.id}` ? 'sel' : ''}`} onClick={() => { onChange(`asset:${a.id}`); setOpen(false); }} title={a.name}>
                <img src={lib.urls[a.id]} alt={a.name} />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

/** Renders any schema field. */
export const FieldControl: React.FC<{ field: Field; ctx: Ctx; prefix?: string; onStyle?: (key: string) => void }> = ({ field: f, ctx, prefix = '', onStyle }) => {
  const path = prefix + f.path;
  const v = getPath(ctx.value, path);
  const d = getPath(ctx.defaults, path);
  const set = (x: unknown) => ctx.set(path, x, path);
  const styleBtn = f.styleKey && onStyle ? (
    <button type="button" className="ed-mini" onClick={(e) => { e.preventDefault(); onStyle(f.styleKey!); }}>
      Style
    </button>
  ) : null;
  switch (f.type) {
    case 'text':
      return (
        <Row label={f.label} hint={f.help} stack>
          <span className="ed-inline"><TextInput value={String(v ?? '')} onChange={set} maxLength={f.maxLength} />{styleBtn}</span>
        </Row>
      );
    case 'textarea':
      return (
        <Row label={f.label} hint={f.help} stack>
          <span className="ed-inline"><TextArea value={String(v ?? '')} onChange={set} />{styleBtn}</span>
        </Row>
      );
    case 'lines':
      return (
        <Row label={f.label} hint="One line per row" stack>
          <span className="ed-inline">
            <TextArea rows={Math.max(2, ((v as string[]) ?? []).length)} value={((v as string[]) ?? []).join('\n')} onChange={(t) => set(t.split('\n'))} />
            {styleBtn}
          </span>
        </Row>
      );
    case 'number':
      return (
        <Row label={f.label} hint={f.help}>
          <NumberInput value={Number(v ?? 0)} onChange={set} min={f.min} max={f.max} step={f.step} />
        </Row>
      );
    case 'toggle':
      return (
        <Row label={f.label} hint={f.help}>
          <Toggle value={!!v} onChange={set} label={f.label} />
        </Row>
      );
    case 'select':
      return (
        <Row label={f.label}>
          <Select value={String(v ?? '')} onChange={set} options={f.options ?? []} />
        </Row>
      );
    case 'color':
      return (
        <Row label={f.label}>
          <ColorInput value={String(v ?? '#000000')} onChange={set} onReset={v !== d ? () => set(d) : undefined} />
        </Row>
      );
    case 'image':
      return <ImageField label={f.label} value={(v as string | null) ?? null} fallback={(d as string | null) ?? null} onChange={set} lib={ctx.lib} />;
    case 'group':
      return (
        <div className="ed-group">
          <h4>{f.label}</h4>
          {f.item!.map((sub) => (
            <FieldControl key={sub.path} field={sub} ctx={ctx} prefix={path + '.'} />
          ))}
        </div>
      );
    case 'list': {
      const arr = (v as unknown[]) ?? [];
      const defItem = ((d as unknown[]) ?? [])[0];
      return (
        <div className="ed-group">
          <h4>{f.label}</h4>
          {arr.map((_, i) => (
            <details key={i} className="ed-item">
              <summary>
                {f.itemLabel ?? 'Item'} {i + 1}
                <span className="ed-item-title">{String((arr[i] as Record<string, unknown>)?.title ?? (arr[i] as Record<string, unknown>)?.name ?? (arr[i] as Record<string, unknown>)?.value ?? '')}</span>
              </summary>
              {f.item!.map((sub) => (
                <FieldControl key={sub.path} field={sub} ctx={ctx} prefix={`${path}.${i}.`} />
              ))}
              <span className="ed-actions">
                <Btn disabled={i === 0} onClick={() => { const n = [...arr]; [n[i - 1], n[i]] = [n[i], n[i - 1]]; set(n); }}>Move up</Btn>
                <Btn disabled={i === arr.length - 1} onClick={() => { const n = [...arr]; [n[i + 1], n[i]] = [n[i], n[i + 1]]; set(n); }}>Move down</Btn>
                <Btn onClick={() => set([...arr.slice(0, i + 1), structuredClone(arr[i]), ...arr.slice(i + 1)])}>Duplicate</Btn>
                <Btn tone="danger" disabled={arr.length <= 1} onClick={() => set(arr.filter((_, j) => j !== i))}>Remove</Btn>
              </span>
            </details>
          ))}
          {defItem !== undefined && (
            <Btn onClick={() => set([...arr, structuredClone(arr[arr.length - 1] ?? defItem)])}>Add {f.itemLabel?.toLowerCase() ?? 'item'}</Btn>
          )}
        </div>
      );
    }
  }
};

const WEIGHTS = [400, 500, 600, 700, 800, 900].map((w) => ({ value: String(w), label: String(w) }));

/** Per-text style controls (size, weight, colour, alignment, spacing, line height, position, shadow, highlight). */
export const StyleEditor: React.FC<{ label: string; value: TextStyle; onChange: (s: TextStyle, key: string) => void; onClose: () => void }> = ({ label, value: s, onChange, onClose }) => {
  const set = (k: keyof TextStyle, v: unknown) => onChange(setPath(s, k, v) as TextStyle, `style.${label}.${k}`);
  const clear = (k: keyof TextStyle) => {
    const n = { ...s };
    delete n[k];
    onChange(n, `style.${label}.${k}.clear`);
  };
  const ref = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => ref.current?.scrollIntoView({ block: 'start', behavior: 'smooth' }), []);
  return (
    <div className="ed-style" ref={ref}>
      <header>
        <strong>Style · {label}</strong>
        <span className="ed-actions">
          <Btn tone="ghost" onClick={() => onChange({}, `style.${label}.reset`)}>Reset</Btn>
          <Btn onClick={onClose}>Done</Btn>
        </span>
      </header>
      <Row label="Size"><Slider value={s.scale ?? 1} min={0.5} max={1.6} step={0.01} onChange={(v) => set('scale', v)} format={(v) => `${Math.round(v * 100)}%`} /></Row>
      <Row label="Weight"><Select value={String(s.weight ?? '')} onChange={(v) => (v ? set('weight', Number(v)) : clear('weight'))} options={[{ value: '', label: 'Designed' }, ...WEIGHTS]} /></Row>
      <Row label="Colour"><ColorInput value={s.color ?? '#FFFFFF'} onChange={(v) => set('color', v)} onReset={s.color ? () => clear('color') : undefined} /></Row>
      <Row label="Highlight colour"><ColorInput value={s.highlight ?? '#45FFE6'} onChange={(v) => set('highlight', v)} onReset={s.highlight ? () => clear('highlight') : undefined} /></Row>
      <Row label="Alignment"><Segmented value={s.align ?? 'center'} onChange={(v) => set('align', v)} options={[{ value: 'left', label: 'Left' }, { value: 'center', label: 'Centre' }, { value: 'right', label: 'Right' }]} /></Row>
      <Row label="Letter spacing"><Slider value={s.letterSpacing ?? 0} min={-0.08} max={0.4} step={0.005} onChange={(v) => set('letterSpacing', v)} format={(v) => `${v >= 0 ? '+' : ''}${v.toFixed(3)}em`} /></Row>
      <Row label="Line height"><Slider value={s.lineHeight ?? 1} min={0.7} max={1.8} step={0.01} onChange={(v) => set('lineHeight', v)} /></Row>
      <Row label="Move X"><Slider value={s.x ?? 0} min={-300} max={300} step={1} onChange={(v) => set('x', v)} format={(v) => `${v}px`} /></Row>
      <Row label="Move Y"><Slider value={s.y ?? 0} min={-500} max={500} step={1} onChange={(v) => set('y', v)} format={(v) => `${v}px`} /></Row>
      <Row label="Shadow"><Slider value={s.shadow ?? 0} min={0} max={1} step={0.01} onChange={(v) => set('shadow', v)} /></Row>
      <small className="ed-muted">Copy auto-fits its line, so larger sizes stay inside the safe zone unless moved.</small>
    </div>
  );
};
