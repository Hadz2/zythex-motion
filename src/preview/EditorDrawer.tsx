import React, { useState } from 'react';
import type { AdId } from '../compositions/registry';
import { COLOR_LABELS, DEFAULT_BRAND, type BrandColors, type BrandSettings } from '../config/brand';
import { DEFAULT_MIX, type AudioMix } from '../config/audio';
import { DEFAULT_VAULT, type CardContent, type VaultProps } from '../config/vault';
import { DEFAULT_CHECKOUT, type CheckoutProps } from '../config/checkout';
import { computeBreakdown, formatCents } from '../utils/pricing';
import { Icon } from './Icons';

type Props = {
  open: boolean;
  onClose: () => void;
  adId: AdId;
  vault: VaultProps;
  setVault: (v: VaultProps | ((p: VaultProps) => VaultProps)) => void;
  checkout: CheckoutProps;
  setCheckout: (v: CheckoutProps | ((p: CheckoutProps) => CheckoutProps)) => void;
};

type Tab = 'copy' | 'brand' | 'audio';

const Field: React.FC<{ label: string; value: string; onChange: (v: string) => void; multiline?: boolean; hint?: string }> = ({ label, value, onChange, multiline, hint }) => (
  <label className="field">
    <span>{label}</span>
    {multiline ? <textarea value={value} rows={3} onChange={(e) => onChange(e.target.value)} /> : <input value={value} onChange={(e) => onChange(e.target.value)} />}
    {hint && <small>{hint}</small>}
  </label>
);

const Section: React.FC<{ title: string; children: React.ReactNode; defaultOpen?: boolean }> = ({ title, children, defaultOpen = true }) => {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className={`section ${open ? 'open' : ''}`}>
      <button className="section-head" onClick={() => setOpen((v) => !v)}>
        {title}
        <Icon name="chevron" />
      </button>
      {open && <div className="section-body">{children}</div>}
    </div>
  );
};

/** Dollars text ↔ integer cents. */
const CentsField: React.FC<{ label: string; cents: number; onChange: (c: number) => void }> = ({ label, cents, onChange }) => {
  const [text, setText] = useState((cents / 100).toFixed(2));
  return (
    <label className="field">
      <span>{label}</span>
      <input
        inputMode="decimal"
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          const m = e.target.value.replace(/[^0-9.]/g, '').match(/^(\d*)(?:\.(\d{0,2}))?/);
          if (m) onChange(Number(m[1] || 0) * 100 + Number((m[2] ?? '').padEnd(2, '0') || 0));
        }}
      />
    </label>
  );
};

export const EditorDrawer: React.FC<Props> = ({ open, onClose, adId, vault, setVault, checkout, setCheckout }) => {
  const [tab, setTab] = useState<Tab>('copy');
  const brand = adId === 'TheVault' ? vault.brand : checkout.brand;
  const audio = adId === 'TheVault' ? vault.audio : checkout.audio;

  // Brand + audio are shared across both ads
  const setBrand = (b: Partial<BrandSettings>) => {
    setVault((v) => ({ ...v, brand: { ...v.brand, ...b } }));
    setCheckout((v) => ({ ...v, brand: { ...v.brand, ...b } }));
  };
  const setColor = (k: keyof BrandColors, val: string) => {
    setVault((v) => ({ ...v, brand: { ...v.brand, colors: { ...v.brand.colors, [k]: val } } }));
    setCheckout((v) => ({ ...v, brand: { ...v.brand, colors: { ...v.brand.colors, [k]: val } } }));
  };
  const setAudio = (a: Partial<AudioMix>) => {
    setVault((v) => ({ ...v, audio: { ...v.audio, ...a } }));
    setCheckout((v) => ({ ...v, audio: { ...v.audio, ...a } }));
  };
  const setCard = (i: number, patch: Partial<CardContent>) => setVault((v) => ({ ...v, cards: v.cards.map((c, j) => (j === i ? { ...c, ...patch } : c)) }));

  const onLogo = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setBrand({ logoSrc: String(reader.result) });
    reader.readAsDataURL(file);
  };

  const exportProps = () => {
    const data = adId === 'TheVault' ? vault : checkout;
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${adId}.props.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const resetCurrent = () => {
    if (!confirm('Reset all edits for this advertisement?')) return;
    if (adId === 'TheVault') setVault({ ...DEFAULT_VAULT, brand: vault.brand, audio: vault.audio });
    else setCheckout({ ...DEFAULT_CHECKOUT, brand: checkout.brand, audio: checkout.audio });
  };

  const breakdown = computeBreakdown(checkout.products.slice(0, 3).map((p) => p.priceCents), checkout.discountPercent);

  return (
    <>
      <div className={`scrim ${open ? 'show' : ''}`} onClick={onClose} />
      <aside className={`drawer ${open ? 'open' : ''}`} aria-hidden={!open}>
        <div className="grabber" />
        <div className="drawer-head">
          <h2>Edit {adId === 'TheVault' ? '01 — The Vault' : '02 — Checkout'}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close editor">
            <Icon name="close" />
          </button>
        </div>
        <div className="tabs">
          {(['copy', 'brand', 'audio'] as Tab[]).map((t) => (
            <button key={t} className={tab === t ? 'active' : ''} onClick={() => setTab(t)}>
              {t === 'copy' ? 'Copy & prices' : t === 'brand' ? 'Brand' : 'Audio'}
            </button>
          ))}
        </div>

        <div className="drawer-body">
          {tab === 'copy' && adId === 'TheVault' && (
            <>
              <Section title="Carousel">
                <Field label="Label above carousel" value={vault.kicker} onChange={(kicker) => setVault((v) => ({ ...v, kicker }))} />
              </Section>
              <Section title="Featured card">
                <div className="grid2">
                  <Field label="Label" value={vault.featured.label} onChange={(label) => setVault((v) => ({ ...v, featured: { ...v.featured, label } }))} />
                  <Field label="Note" value={vault.featured.note} onChange={(note) => setVault((v) => ({ ...v, featured: { ...v.featured, note } }))} />
                  <Field label="Value (e.g. 25%)" value={vault.featured.value} onChange={(value) => setVault((v) => ({ ...v, featured: { ...v.featured, value } }))} />
                  <Field label="Unit" value={vault.featured.unit} onChange={(unit) => setVault((v) => ({ ...v, featured: { ...v.featured, unit } }))} />
                </div>
              </Section>
              <Section title="Promotional panel">
                <Field label="Header" value={vault.panel.header} onChange={(header) => setVault((v) => ({ ...v, panel: { ...v.panel, header } }))} />
                {vault.panel.headline.map((line, i) => (
                  <Field
                    key={i}
                    label={`Headline line ${i + 1}`}
                    value={line}
                    hint={i === 0 ? '*gold words*   _aqua words_' : undefined}
                    onChange={(val) => setVault((v) => ({ ...v, panel: { ...v.panel, headline: v.panel.headline.map((l, j) => (j === i ? val : l)) } }))}
                  />
                ))}
                <Field label="Supporting text" value={vault.panel.supporting} onChange={(supporting) => setVault((v) => ({ ...v, panel: { ...v.panel, supporting } }))} multiline />
              </Section>
              <Section title="Information banners">
                {vault.banners.map((b, i) => (
                  <Field key={i} label={`Banner ${i + 1}`} value={b} onChange={(val) => setVault((v) => ({ ...v, banners: v.banners.map((x, j) => (j === i ? val : x)) }))} />
                ))}
              </Section>
              <Section title="Carousel cards" defaultOpen={false}>
                {vault.cards.map((card, i) => (
                  <div className="card-edit" key={i}>
                    <div className={`swatch theme-${card.theme}`}>{card.theme}</div>
                    <div className="grid2">
                      <Field label="Label" value={card.label} onChange={(label) => setCard(i, { label })} />
                      <Field label="Note" value={card.note} onChange={(note) => setCard(i, { note })} />
                      <Field label="Value" value={card.value} onChange={(value) => setCard(i, { value })} />
                      <Field label="Unit" value={card.unit} onChange={(unit) => setCard(i, { unit })} />
                    </div>
                  </div>
                ))}
              </Section>
              <Section title="Outro" defaultOpen={false}>
                <Field label="Tagline under logo (optional)" value={vault.outroTagline} onChange={(outroTagline) => setVault((v) => ({ ...v, outroTagline }))} />
              </Section>
            </>
          )}

          {tab === 'copy' && adId === 'Checkout' && (
            <>
              <Section title="Opening hook">
                <Field label="Headline" value={checkout.hook.headline} onChange={(headline) => setCheckout((v) => ({ ...v, hook: { ...v.hook, headline } }))} />
                <div className="grid2">
                  <label className="field">
                    <span>Discount %</span>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={0}
                      max={100}
                      value={checkout.discountPercent}
                      onChange={(e) => setCheckout((v) => ({ ...v, discountPercent: Math.max(0, Math.min(100, Math.round(Number(e.target.value) || 0))) }))}
                    />
                  </label>
                  <Field label="Word under %" value={checkout.hook.off} onChange={(off) => setCheckout((v) => ({ ...v, hook: { ...v.hook, off } }))} />
                </div>
              </Section>
              <Section title="Checkout & prices">
                <Field label="Floating pill" value={checkout.pill} onChange={(pill) => setCheckout((v) => ({ ...v, pill }))} />
                <Field label="Notification banner" value={checkout.notification} onChange={(notification) => setCheckout((v) => ({ ...v, notification }))} hint="Tokens: {pct} {subtotal} {savings} {total}" />
                {checkout.products.slice(0, 3).map((p, i) => (
                  <div className="grid2" key={i}>
                    <Field label={`Product ${i + 1}`} value={p.name} onChange={(name) => setCheckout((v) => ({ ...v, products: v.products.map((x, j) => (j === i ? { ...x, name } : x)) }))} />
                    <CentsField label={`Price ${i + 1} (${checkout.currency})`} cents={p.priceCents} onChange={(priceCents) => setCheckout((v) => ({ ...v, products: v.products.map((x, j) => (j === i ? { ...x, priceCents } : x)) }))} />
                  </div>
                ))}
                <Field label="Discount line" value={checkout.discountLabel} onChange={(discountLabel) => setCheckout((v) => ({ ...v, discountLabel }))} />
                <Field label="Savings badge" value={checkout.savingsBadge} onChange={(savingsBadge) => setCheckout((v) => ({ ...v, savingsBadge }))} />
                <div className="calc">
                  <span>Subtotal {formatCents(breakdown.subtotalCents, checkout.currency)}</span>
                  <span>− {formatCents(breakdown.savingsCents, checkout.currency)}</span>
                  <b>= {formatCents(breakdown.totalCents, checkout.currency)}</b>
                </div>
              </Section>
              <Section title="Kinetic typography">
                <Field label="Line 1 (ink)" value={checkout.closing.line1} onChange={(line1) => setCheckout((v) => ({ ...v, closing: { ...v.closing, line1 } }))} />
                <Field label="Line 2 (teal)" value={checkout.closing.line2} onChange={(line2) => setCheckout((v) => ({ ...v, closing: { ...v.closing, line2 } }))} />
              </Section>
              <Section title="Brand outro">
                <Field label="Headline (\n = new line)" value={checkout.outro.headline} onChange={(headline) => setCheckout((v) => ({ ...v, outro: { ...v.outro, headline } }))} />
                <Field label="Supporting information" value={checkout.outro.supporting} onChange={(supporting) => setCheckout((v) => ({ ...v, outro: { ...v.outro, supporting } }))} />
                <Field label="Disclosure" value={checkout.outro.disclosure} onChange={(disclosure) => setCheckout((v) => ({ ...v, outro: { ...v.outro, disclosure } }))} multiline />
              </Section>
            </>
          )}

          {tab === 'brand' && (
            <>
              <Section title="Logo">
                <div className="logo-row">
                  <div className="logo-preview">{brand.logoSrc ? <img src={brand.logoSrc.startsWith('data:') || brand.logoSrc.startsWith('http') ? brand.logoSrc : `/${brand.logoSrc}`} alt="" /> : <em>Built-in placeholder</em>}</div>
                  <label className="file-btn">
                    Upload
                    <input type="file" accept="image/svg+xml,image/png,image/webp" onChange={(e) => onLogo(e.target.files?.[0])} />
                  </label>
                  {brand.logoSrc && (
                    <button className="ghost" onClick={() => setBrand({ logoSrc: null })}>
                      Reset
                    </button>
                  )}
                </div>
                <label className="toggle">
                  <input type="checkbox" checked={brand.tintLogoOnDark} onChange={(e) => setBrand({ tintLogoOnDark: e.target.checked })} />
                  Render custom logo white on dark backgrounds
                </label>
                <Field label="Brand name (placeholder wordmark)" value={brand.brandName} onChange={(brandName) => setBrand({ brandName })} />
              </Section>
              <Section title="Brand colours">
                <div className="colors">
                  {(Object.keys(COLOR_LABELS) as (keyof BrandColors)[]).map((k) => (
                    <label key={k} className="color">
                      <input type="color" value={brand.colors[k]} onChange={(e) => setColor(k, e.target.value.toUpperCase())} />
                      <span>
                        {COLOR_LABELS[k]}
                        <code>{brand.colors[k]}</code>
                      </span>
                    </label>
                  ))}
                </div>
                <button className="ghost" onClick={() => setBrand({ colors: DEFAULT_BRAND.colors })}>
                  Restore default palette
                </button>
              </Section>
            </>
          )}

          {tab === 'audio' && (
            <Section title="Mix">
              {(
                [
                  ['master', 'Master volume'],
                  ['music', 'Background rhythm'],
                  ['sfx', 'Sound effects'],
                ] as const
              ).map(([k, label]) => (
                <label key={k} className="slider">
                  <span>
                    {label} <b>{Math.round(audio[k] * 100)}%</b>
                  </span>
                  <input type="range" min={0} max={1} step={0.01} value={audio[k]} onChange={(e) => setAudio({ [k]: Number(e.target.value) })} />
                </label>
              ))}
              <label className="toggle">
                <input type="checkbox" checked={audio.muted} onChange={(e) => setAudio({ muted: e.target.checked })} />
                Export without audio (mute in render)
              </label>
              <button className="ghost" onClick={() => setAudio(DEFAULT_MIX)}>
                Restore default mix
              </button>
            </Section>
          )}

          <div className="drawer-actions">
            <button className="ghost" onClick={resetCurrent}>
              Reset copy
            </button>
            <button className="solid" onClick={exportProps}>
              <Icon name="download" /> Export props JSON
            </button>
          </div>
          <p className="hint">
            Edits save on this device and update the preview instantly. Use <b>Export props JSON</b> with the “Render videos” GitHub workflow (or <code>--props</code>) to render the edited version.
          </p>
        </div>
      </aside>
    </>
  );
};
