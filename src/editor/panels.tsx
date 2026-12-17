import React, { useState } from 'react';
import { Thumbnail } from '@remotion/player';
import type { AdDocument, SceneEntry } from '../engine/document';
import { buildTimeline, defaultPropsFor, defaultScenes, uid } from '../engine/document';
import { getPath, setPath, type AdTemplate } from '../engine/templates';
import { DEFAULT_TUNING, TUNING_DEFS, type TuningKey } from '../engine/tuning';
import type { TextStyle } from '../engine/textStyle';
import { Studio, studioPropsFor } from '../engine/Studio';
import type { AudioMix, TrackSetting } from '../config/audio';
import { FieldControl, StyleEditor, type Ctx } from './fields';
import type { AssetLib } from './useAssets';
import { Btn, ConfirmBtn, FileButton, Notice, Row, Segmented, Slider, Toggle, Section } from './ui';

export type PanelProps = {
  doc: AdDocument;
  tpl: AdTemplate;
  update: (fn: (d: AdDocument) => AdDocument, key?: string) => void;
  lib: AssetLib;
  /** Seek the preview to an output frame (60 fps timeline). */
  seek: (frame60: number, play?: boolean) => void;
};

const setProp = (update: PanelProps['update']) => (path: string, v: unknown, key?: string) => update((d) => ({ ...d, props: setPath(d.props, path, v) }), key ?? path);

/** Output start frame (60 fps) of the first enabled instance of a scene. */
const sceneStart = (doc: AdDocument, tpl: AdTemplate, sceneId: string) => buildTimeline(tpl, doc.scenes).segments.find((s) => s.scene.id === sceneId)?.outStart;

// ───────────────────────────────────────────── TEXT
export const TextEditor: React.FC<PanelProps> = ({ doc, tpl, update, lib, seek }) => {
  const [style, setStyle] = useState<string | null>(null);
  const ctx: Ctx = { value: doc.props, defaults: defaultPropsFor(doc), set: setProp(update), lib };
  const textFields = tpl.fields.filter((f) => f.type !== 'image' && f.type !== 'color' && !f.path.startsWith('promotion.') && f.path !== 'claimsBogoGuaranteed');
  const styleLabel = style ? tpl.textStyles.find((t) => t.key === style)?.label ?? style : '';
  return (
    <div>
      {style && (
        <StyleEditor
          label={styleLabel}
          value={doc.textStyles[style] ?? {}}
          onChange={(s: TextStyle, key) => update((d) => ({ ...d, textStyles: { ...d.textStyles, [style]: s } }), key)}
          onClose={() => setStyle(null)}
        />
      )}
      {tpl.scenes.map((sc) => {
        const fs = textFields.filter((f) => f.scene === sc.id);
        if (!fs.length) return null;
        return (
          <Section key={sc.id} title={sc.name} onTitle={() => { const s = sceneStart(doc, tpl, sc.id); if (s !== undefined) seek(s + Math.round((sc.view ?? 0.5) * (buildTimeline(tpl, doc.scenes).segments.find((g) => g.scene.id === sc.id)?.len ?? 0))); }}
            right={<button className="ed-mini" onClick={() => { const s = sceneStart(doc, tpl, sc.id); if (s !== undefined) seek(s + Math.round((sc.view ?? 0.5) * (buildTimeline(tpl, doc.scenes).segments.find((g) => g.scene.id === sc.id)?.len ?? 0))); }}>View</button>}>
            {fs.map((f) => (
              <FieldControl key={f.path} field={f} ctx={ctx} onStyle={(k) => { setStyle(k); const s = sceneStart(doc, tpl, sc.id); if (s !== undefined) seek(s + Math.round((sc.view ?? 0.5) * (buildTimeline(tpl, doc.scenes).segments.find((g) => g.scene.id === sc.id)?.len ?? 0))); }} />
            ))}
          </Section>
        );
      })}
      <Notice>Markup: <code>_word_</code> = aqua highlight, <code>*word*</code> = gold highlight. Every line auto-fits its width.</Notice>
    </div>
  );
};

// ───────────────────────────────────────────── ASSETS
export const AssetManager: React.FC<PanelProps & { presets: { list: { id: string; name: string; data: unknown }[]; save: (name: string, data: unknown) => void; remove: (id: string) => void } }> = ({ doc, tpl, update, lib, presets }) => {
  const ctx: Ctx = { value: doc.props, defaults: defaultPropsFor(doc), set: setProp(update), lib };
  const imageFields = tpl.fields.filter((f) => f.type === 'image');
  const colorFields = tpl.fields.filter((f) => f.type === 'color');
  const rewardList = tpl.fields.find((f) => f.type === 'list' && f.item?.some((i) => i.type === 'image'));
  const [name, setName] = useState('');
  const brand = doc.props.brand;
  const [err, setErr] = useState('');
  return (
    <div>
      <Section title="Logos, case & product art">
        {imageFields.map((f) => (
          <FieldControl key={f.path} field={f} ctx={ctx} />
        ))}
      </Section>
      {rewardList && (
        <Section title="Reward / card artwork">
          {((getPath(doc.props, rewardList.path) as unknown[]) ?? []).map((_, i) => (
            <FieldControl key={i} field={{ ...rewardList.item!.find((x) => x.type === 'image')!, label: `${rewardList.itemLabel} ${i + 1}` }} ctx={ctx} prefix={`${rewardList.path}.${i}.`} />
          ))}
        </Section>
      )}
      <Section title="Brand colours">
        {colorFields.map((f) => (
          <FieldControl key={f.path} field={f} ctx={ctx} />
        ))}
      </Section>
      <Section title="Brand presets">
        <Row label="Save current brand (logos + colours)" stack>
          <span className="ed-inline">
            <input className="ed-input" placeholder="Preset name" value={name} onChange={(e) => setName(e.target.value)} />
            <Btn disabled={!brand} onClick={() => { presets.save(name.trim() || `Brand ${presets.list.length + 1}`, { brand, caseColors: doc.props.caseColors }); setName(''); }}>Save</Btn>
          </span>
        </Row>
        {presets.list.map((p) => (
          <div className="ed-list-row" key={p.id}>
            <span>{p.name}</span>
            <span className="ed-actions">
              <Btn onClick={() => update((d) => {
                const data = p.data as { brand?: unknown; caseColors?: unknown };
                let props = d.props;
                if (data.brand && 'brand' in props) props = { ...props, brand: data.brand };
                if (data.caseColors && 'caseColors' in props) props = { ...props, caseColors: data.caseColors };
                return { ...d, props };
              }, 'preset')}>Apply</Btn>
              <ConfirmBtn onConfirm={() => presets.remove(p.id)}>Delete</ConfirmBtn>
            </span>
          </div>
        ))}
        {!presets.list.length && <small className="ed-muted">No brand presets yet.</small>}
      </Section>
      <Section title={`Shared library (${lib.assets.length})`}>
        <FileButton accept="image/*,audio/*" onFile={async (f) => { try { setErr(''); await lib.add(f, f.type.startsWith('audio') ? 'audio' : 'image'); } catch (e) { setErr((e as Error).message); } }}>Upload to library…</FileButton>
        {err && <Notice tone="error">{err}</Notice>}
        {lib.assets.map((a) => (
          <div className="ed-list-row" key={a.id}>
            <span className="ed-asset-name">
              {a.type.startsWith('image/') ? <img className="ed-mini-thumb" src={lib.urls[a.id]} alt="" /> : <span className="ed-mini-thumb">♪</span>}
              {a.name} <small>{(a.size / 1024).toFixed(0)} KB</small>
            </span>
            <ConfirmBtn onConfirm={() => lib.remove(a.id)}>Delete</ConfirmBtn>
          </div>
        ))}
        <small className="ed-muted">Uploads are stored on this device (IndexedDB) and shared by every project.</small>
      </Section>
    </div>
  );
};

// ───────────────────────────────────────────── SCENES
const fmt = (f: number) => `${(f / 60).toFixed(2)}s`;

export const SceneEditor: React.FC<PanelProps & { assetUrls: Record<string, string> }> = ({ doc, tpl, update, seek, assetUrls }) => {
  const { segments, total } = buildTimeline(tpl, doc.scenes);
  const setScenes = (fn: (s: SceneEntry[]) => SceneEntry[], key = 'scenes') => update((d) => ({ ...d, scenes: fn(d.scenes) }), key);
  const thumbProps = studioPropsFor(doc, { assets: assetUrls, quality: 'performance' });
  return (
    <div>
      <Section title={`Timeline · ${fmt(total)}`} right={<ConfirmBtn tone="ghost" onConfirm={() => setScenes(() => defaultScenes(tpl), 'scenes.reset')}>Reset all</ConfirmBtn>}>
        {doc.scenes.map((e, i) => {
          const sc = tpl.scenes.find((s) => s.id === e.sceneId)!;
          const orig = sc.end - sc.start;
          const seg = segments.find((s) => s.entry.uid === e.uid);
          const thumbFrame = seg ? Math.round(seg.outStart + Math.min(seg.len - 1, seg.len * 0.55)) : 0;
          const dup = doc.scenes.filter((x) => x.sceneId === e.sceneId).length > 1;
          const speed = orig / e.duration;
          return (
            <div key={e.uid} className={`ed-scene ${e.enabled ? '' : 'off'}`}>
              <button className="ed-scene-thumb" onClick={() => seg && seek(seg.outStart, true)} aria-label={`Preview ${sc.name}`}>
                {seg ? (
                  <Thumbnail component={Studio} inputProps={thumbProps} compositionWidth={1080} compositionHeight={1920} durationInFrames={Math.max(1, total)} fps={60} frameToDisplay={thumbFrame} style={{ width: 72, height: 128 }} />
                ) : (
                  <span>Off</span>
                )}
              </button>
              <div className="ed-scene-body">
                <div className="ed-scene-head">
                  <strong>{i + 1}. {sc.name}</strong>
                  <small>{seg ? `${fmt(seg.outStart)} → ${fmt(seg.outStart + seg.len)}` : 'disabled'}</small>
                </div>
                <Row label="Duration">
                  <Slider value={e.duration} min={Math.round(orig * 0.4)} max={Math.round(orig * 2.5)} step={1} onChange={(v) => setScenes((s) => s.map((x) => (x.uid === e.uid ? { ...x, duration: v } : x)), `dur.${e.uid}`)} format={(v) => `${fmt(v)} · ${(orig / v).toFixed(2)}×`} onReset={() => setScenes((s) => s.map((x) => (x.uid === e.uid ? { ...x, duration: orig } : x)))} />
                </Row>
                <Row label="Speed">
                  <Segmented value={Math.abs(speed - 0.5) < 0.01 ? 0.5 : Math.abs(speed - 0.75) < 0.01 ? 0.75 : Math.abs(speed - 1) < 0.01 ? 1 : Math.abs(speed - 1.25) < 0.01 ? 1.25 : Math.abs(speed - 1.5) < 0.01 ? 1.5 : 0}
                    onChange={(v) => v && setScenes((s) => s.map((x) => (x.uid === e.uid ? { ...x, duration: Math.round(orig / v) } : x)))}
                    options={[0.5, 0.75, 1, 1.25, 1.5].map((v) => ({ value: v, label: `${v}×` }))} />
                </Row>
                <span className="ed-actions wrap">
                  <label className="ed-check"><Toggle value={e.enabled} onChange={(v) => setScenes((s) => s.map((x) => (x.uid === e.uid ? { ...x, enabled: v } : x)))} label="Enabled" /> On</label>
                  <label className="ed-check"><Toggle value={!e.muted} onChange={(v) => setScenes((s) => s.map((x) => (x.uid === e.uid ? { ...x, muted: !v } : x)))} label="Sound" /> Sound</label>
                  <Btn disabled={i === 0} onClick={() => setScenes((s) => { const n = [...s]; [n[i - 1], n[i]] = [n[i], n[i - 1]]; return n; })}>↑</Btn>
                  <Btn disabled={i === doc.scenes.length - 1} onClick={() => setScenes((s) => { const n = [...s]; [n[i + 1], n[i]] = [n[i], n[i + 1]]; return n; })}>↓</Btn>
                  <Btn onClick={() => setScenes((s) => [...s.slice(0, i + 1), { ...e, uid: `${e.sceneId}-${uid()}` }, ...s.slice(i + 1)])}>Duplicate</Btn>
                  {dup && <ConfirmBtn onConfirm={() => setScenes((s) => s.filter((x) => x.uid !== e.uid))}>Delete</ConfirmBtn>}
                  <Btn tone="ghost" onClick={() => setScenes((s) => s.map((x) => (x.uid === e.uid ? { ...x, duration: orig, enabled: true, muted: false } : x)))}>Reset</Btn>
                </span>
              </div>
            </div>
          );
        })}
      </Section>
      <Notice>Timings recalculate automatically: changing a scene's duration plays it faster or slower and moves every later scene (and its sounds).</Notice>
    </div>
  );
};

// ───────────────────────────────────────────── MOTION
export const AnimationEditor: React.FC<PanelProps> = ({ doc, tpl, update }) => {
  const val = (k: TuningKey) => doc.tuning[k] ?? DEFAULT_TUNING[k];
  const setT = (k: TuningKey, v: number) => update((d) => ({ ...d, tuning: { ...d.tuning, [k]: v } }), `tune.${k}`);
  const applyAll = (level: 0 | 1 | 2) => update((d) => ({ ...d, tuning: Object.fromEntries(tpl.tuning.map((k) => [k, TUNING_DEFS[k].presets[level]])) }), 'tune.preset');
  return (
    <div>
      <Section title="Presets" right={<Btn tone="ghost" onClick={() => update((d) => ({ ...d, tuning: {} }), 'tune.reset')}>Reset</Btn>}>
        <span className="ed-actions">
          <Btn onClick={() => applyAll(0)}>Low</Btn>
          <Btn onClick={() => applyAll(1)}>Medium (designed)</Btn>
          <Btn onClick={() => applyAll(2)}>High</Btn>
        </span>
      </Section>
      <Section title="Animation">
        {tpl.tuning.map((k) => {
          const def = TUNING_DEFS[k];
          return (
            <div key={k} className="ed-tune">
              <Row label={def.label}>
                <Slider value={val(k)} min={def.min} max={def.max} step={def.step} onChange={(v) => setT(k, v)} format={(v) => `${Math.round(v * 100)}%`} onReset={() => setT(k, 1)} />
              </Row>
              <span className="ed-actions small">
                {(['Low', 'Med', 'High'] as const).map((l, i) => (
                  <button key={l} className={`ed-mini ${Math.abs(val(k) - def.presets[i]) < 1e-6 ? 'active' : ''}`} onClick={() => setT(k, def.presets[i])}>{l}</button>
                ))}
              </span>
            </div>
          );
        })}
      </Section>
    </div>
  );
};

// ───────────────────────────────────────────── AUDIO
export const AudioEditor: React.FC<PanelProps> = ({ doc, tpl, update, lib }) => {
  const mix = doc.props.audio as AudioMix;
  const setMix = (k: keyof AudioMix, v: unknown) => update((d) => ({ ...d, props: { ...d.props, audio: { ...(d.props.audio as AudioMix), [k]: v } } }), `mix.${k}`);
  const tr = (id: string): TrackSetting => doc.audio.tracks[id] ?? {};
  const setTr = (id: string, patch: Partial<TrackSetting>, key: string) => update((d) => ({ ...d, audio: { ...d.audio, tracks: { ...d.audio.tracks, [id]: { ...d.audio.tracks[id], ...patch } } } }), key);
  const [err, setErr] = useState('');
  return (
    <div>
      <Section title="Mix">
        <Row label="Master"><Slider value={mix.master} min={0} max={1} step={0.01} onChange={(v) => setMix('master', v)} format={(v) => `${Math.round(v * 100)}%`} /></Row>
        <Row label="Music"><Slider value={mix.music} min={0} max={1} step={0.01} onChange={(v) => setMix('music', v)} format={(v) => `${Math.round(v * 100)}%`} /></Row>
        <Row label="Sound effects"><Slider value={mix.sfx} min={0} max={1} step={0.01} onChange={(v) => setMix('sfx', v)} format={(v) => `${Math.round(v * 100)}%`} /></Row>
        <Row label="Music on"><Toggle value={doc.audio.musicEnabled} onChange={(v) => update((d) => ({ ...d, audio: { ...d.audio, musicEnabled: v } }))} label="Music on" /></Row>
        <Row label="Mute everything"><Toggle value={mix.muted} onChange={(v) => setMix('muted', v)} label="Mute" /></Row>
        <small className="ed-muted">Levels are capped so the export cannot clip: every gain is limited to 100% of the balanced design.</small>
      </Section>
      <Section title="Tracks">
        {err && <Notice tone="error">{err}</Notice>}
        {tpl.tracks.map((t) => {
          const s = tr(t.id);
          const rep = s.src?.startsWith('asset:') ? lib.assets.find((a) => a.id === s.src!.slice(6)) : null;
          return (
            <details key={t.id} className="ed-item">
              <summary>
                {t.label}
                <span className="ed-item-title">{s.muted ? 'muted' : `${Math.round((s.volume ?? 1) * 100)}%`}{s.offsetMs ? ` · ${s.offsetMs > 0 ? '+' : ''}${s.offsetMs}ms` : ''}{rep ? ' · replaced' : ''}</span>
              </summary>
              <Row label="Volume"><Slider value={s.volume ?? 1} min={0} max={1} step={0.01} onChange={(v) => setTr(t.id, { volume: v }, `tr.${t.id}.v`)} format={(v) => `${Math.round(v * 100)}%`} /></Row>
              <Row label="Muted"><Toggle value={!!s.muted} onChange={(v) => setTr(t.id, { muted: v }, `tr.${t.id}.m`)} label="Muted" /></Row>
              <Row label="Timing"><Slider value={s.offsetMs ?? 0} min={-500} max={500} step={10} onChange={(v) => setTr(t.id, { offsetMs: v }, `tr.${t.id}.o`)} format={(v) => `${v > 0 ? '+' : ''}${v}ms`} /></Row>
              <Row label="Replacement sound" stack>
                <span className="ed-actions">
                  <FileButton accept="audio/mpeg,audio/wav,audio/x-wav,audio/mp4,audio/x-m4a,audio/aac,.mp3,.wav,.m4a" onFile={async (f) => { try { setErr(''); const id = await lib.add(f, 'audio'); setTr(t.id, { src: `asset:${id}` }, `tr.${t.id}.src`); } catch (e) { setErr((e as Error).message); } }}>Upload…</FileButton>
                  {s.src && <Btn tone="ghost" onClick={() => setTr(t.id, { src: null }, `tr.${t.id}.src`)}>Use original</Btn>}
                </span>
                {rep && <small className="ed-muted">Using “{rep.name}”</small>}
              </Row>
            </details>
          );
        })}
      </Section>
      <Section title="Per-scene sound">
        {doc.scenes.map((e, i) => (
          <Row key={e.uid} label={`${i + 1}. ${tpl.scenes.find((s) => s.id === e.sceneId)?.name}`}>
            <Toggle value={!e.muted} onChange={(v) => update((d) => ({ ...d, scenes: d.scenes.map((x) => (x.uid === e.uid ? { ...x, muted: !v } : x)) }))} label="Scene sound" />
          </Row>
        ))}
        <small className="ed-muted">Muting a scene silences its effects; the music bed keeps playing.</small>
      </Section>
    </div>
  );
};
