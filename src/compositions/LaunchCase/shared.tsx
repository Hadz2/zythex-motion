import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { EASE, type EaseFn } from '../../animations/easings';
import { progress } from '../../animations/motion';
import { alpha } from '../../utils/color';
import { displayStack, fitSize } from '../../utils/fonts';
import { stripMarkup } from '../../utils/richText';
import { useQuality } from '../../engine/quality';
import { getTuning, useTuning } from '../../engine/tuning';
import { styled, type TextStyle } from '../../engine/textStyle';

export const CX = 540;
/** Widest a line may be: 150 → 930 keeps every glyph inside the TikTok / Reels safe zone. */
export const MAX_W = 780;

export const GOLD_GRADIENT = 'linear-gradient(180deg, #FFF6D6 0%, #F6DC94 24%, #E2B95C 48%, #B98A39 70%, #F3D48F 88%, #FFF1C4 100%)';

type Seg = { text: string; kind: 'plain' | 'gold' | 'aqua' };
export function parseRich(text: string): Seg[] {
  const out: Seg[] = [];
  const re = /(\*[^*]+\*|_[^_]+_)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push({ text: text.slice(last, m.index), kind: 'plain' });
    out.push({ text: m[0].slice(1, -1), kind: m[0][0] === '*' ? 'gold' : 'aqua' });
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push({ text: text.slice(last), kind: 'plain' });
  return out;
}

/** Words with their highlight kind (markup may span several words). */
function words(text: string) {
  const w: { text: string; kind: Seg['kind'] }[] = [];
  for (const seg of parseRich(text)) for (const part of seg.text.split(/(\s+)/)) if (part) w.push({ text: part, kind: seg.kind });
  return w;
}

export type Palette = { plain: string; aqua: string; gold: string; glow: string };

/** Style of a highlighted run: aqua glows, gold is a metallic gradient with an optional moving sheen. */
export function runStyle(kind: Seg['kind'], pal: Palette, sheen?: number, glowAmt = 1): React.CSSProperties {
  if (kind === 'aqua') return { color: pal.aqua, textShadow: `0 0 ${28 * glowAmt}px ${alpha(pal.glow, 0.55 * glowAmt)}, 0 0 ${70 * glowAmt}px ${alpha(pal.glow, 0.3 * glowAmt)}` };
  if (kind === 'gold') {
    const p = sheen === undefined ? -50 : -30 + sheen * 160;
    return {
      backgroundImage: `linear-gradient(105deg, rgba(255,255,255,0) ${p - 14}%, rgba(255,255,255,0.85) ${p}%, rgba(255,255,255,0) ${p + 14}%), ${GOLD_GRADIENT}`,
      WebkitBackgroundClip: 'text',
      backgroundClip: 'text',
      color: 'transparent',
      filter: `drop-shadow(0 6px 0 rgba(84,56,14,0.85)) drop-shadow(0 18px 30px rgba(0,0,0,0.45))`,
    };
  }
  return { color: pal.plain };
}

/** Auto-fitted size for one line of display copy (markup stripped before measuring). */
export function useFit(text: string, maxSize: number, maxWidth = MAX_W, letterSpacingEm = -0.02, weight = 800) {
  return fitSize(stripMarkup(text), maxWidth, maxSize, weight, letterSpacingEm);
}

/**
 * One line of display type whose words rise through a mask, with optional
 * exit. All copy is plain text with _aqua_ / *gold* markup, fully editable.
 */
export const RiseLine: React.FC<{
  text: string;
  start: number;
  size: number;
  pal: Palette;
  ts?: TextStyle;
  stagger?: number;
  duration?: number;
  ease?: EaseFn;
  weight?: number;
  letterSpacingEm?: number;
  /** Treat every word as this kind (e.g. 'gold' for a fully metallic line). */
  forceKind?: Seg['kind'];
  sheen?: number;
  glowAmt?: number;
  lineHeight?: number;
  style?: React.CSSProperties;
}> = ({ text, start, size, pal, ts = {}, stagger = 4, duration = 20, ease = EASE.out, weight = 800, letterSpacingEm = -0.02, forceKind, sheen, glowAmt = 1, lineHeight = 1.0, style }) => {
  const frame = useCurrentFrame();
  const speed = getTuning().textSpeed;
  const ws = words(text);
  let vi = 0;
  const base = styled(
    { fontFamily: displayStack, fontWeight: weight, fontSize: size, letterSpacing: letterSpacingEm * size, lineHeight, textTransform: 'none', whiteSpace: 'nowrap', display: 'flex', justifyContent: 'center' },
    ts,
  );
  return (
    <div style={{ ...base, clipPath: 'inset(-60% -30% -6% -30%)', ...style }}>
      {ws.map((w, i) => {
        if (/^\s+$/.test(w.text)) return <span key={i} style={{ whiteSpace: 'pre' }}>{w.text}</span>;
        const s = start + (vi++ * stagger) / speed;
        const p = progress(frame, s, s + duration / speed, ease);
        const kind = forceKind ?? w.kind;
        const custom = kind === 'plain' && ts.color ? { color: ts.color } : kind !== 'plain' && ts.highlight ? (kind === 'aqua' ? { color: ts.highlight } : {}) : {};
        return (
          <span key={i} style={{ display: 'inline-block', transform: `translateY(${(1 - p) * 115}%) rotate(${(1 - p) * 5}deg)`, transformOrigin: '0% 100%', ...runStyle(kind, pal, sheen, glowAmt), ...custom }}>
            {w.text}
          </span>
        );
      })}
    </div>
  );
};

/** Deep teal stage with drifting aqua / gold light and fine film grain. */
export const Backdrop: React.FC<{ bg: string; glow: string; gold: string; shell: string; goldAmt?: number; aquaAmt?: number }> = ({ bg, glow, gold, shell, goldAmt = 0, aquaAmt = 1 }) => {
  const frame = useCurrentFrame();
  const q = useQuality();
  const t = useTuning();
  const m = t.backgroundMotion;
  const dx = Math.sin(frame / 95) * 70 * m;
  const dy = Math.cos(frame / 120) * 60 * m;
  return (
    <AbsoluteFill style={{ background: `radial-gradient(120% 80% at 50% 42%, ${shell} 0%, ${bg} 58%, #010C0E 100%)` }}>
      <div style={{ position: 'absolute', left: 540 - 700 + dx, top: 760 - 700 + dy, width: 1400, height: 1400, borderRadius: '50%', background: `radial-gradient(closest-side, ${alpha(glow, 0.16 * aquaAmt * t.glow)}, transparent)` }} />
      <div style={{ position: 'absolute', left: 540 - 600 - dx * 0.8, top: 1250 - 500 - dy, width: 1200, height: 1000, borderRadius: '50%', background: `radial-gradient(closest-side, ${alpha(gold, 0.13 * goldAmt * t.glow)}, transparent)` }} />
      {q !== 'performance' && (
        <svg width="1080" height="1920" style={{ position: 'absolute', inset: 0, opacity: 0.07, mixBlendMode: 'overlay' }}>
          <filter id="lc-grain">
            <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed={Math.floor(frame / 2) % 50} />
            <feColorMatrix type="saturate" values="0" />
          </filter>
          <rect width="1080" height="1920" filter="url(#lc-grain)" />
        </svg>
      )}
      <AbsoluteFill style={{ background: 'radial-gradient(130% 90% at 50% 45%, transparent 55%, rgba(0,0,0,0.55) 100%)' }} />
    </AbsoluteFill>
  );
};

/** Opacity/scale envelope helper for scene exits. */
export const exitOf = (frame: number, at: number, dur = 12) => progress(frame, at, at + dur, EASE.in);
