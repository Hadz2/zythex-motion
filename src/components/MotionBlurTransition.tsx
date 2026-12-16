import React, { useId } from 'react';
import { EASE, type EaseFn } from '../animations/easings';
import { progress } from '../animations/motion';
import { useTuning } from '../engine/tuning';
import { useQuality } from '../engine/quality';

/**
 * Directional (anisotropic) motion blur using an SVG Gaussian filter.
 * stdDeviation is set per frame, so it renders identically in the Player
 * and in the exported MP4. Pass the element's velocity in px/frame.
 */
export const MotionBlur: React.FC<{
  /** Horizontal velocity, px/frame. */
  vx?: number;
  /** Vertical velocity, px/frame. */
  vy?: number;
  /** Blur px per (px/frame) of velocity. ~0.4 approximates a 180° shutter. */
  shutter?: number;
  max?: number;
  children: React.ReactNode;
  style?: React.CSSProperties;
}> = ({ vx = 0, vy = 0, shutter = 0.4, max = 40, children, style }) => {
  const id = useId().replace(/:/g, '');
  const k = useTuning().motionBlur;
  const quality = useQuality();
  const bx = Math.min(max * k, Math.abs(vx) * shutter * k);
  const by = Math.min(max * k, Math.abs(vy) * shutter * k);
  const active = quality !== 'performance' && (bx > 0.25 || by > 0.25);
  return (
    <>
      {active && (
        <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden>
          <filter id={`mb-${id}`} x="-30%" y="-30%" width="160%" height="160%" colorInterpolationFilters="sRGB">
            <feGaussianBlur stdDeviation={`${bx.toFixed(2)} ${by.toFixed(2)}`} />
          </filter>
        </svg>
      )}
      <div style={{ ...style, filter: active ? `url(#mb-${id})` : undefined }}>{children}</div>
    </>
  );
};

/**
 * Enter/exit transition that travels along a vector and blurs in proportion
 * to its own instantaneous speed — fast moves smear, the settle is crisp.
 */
export const MotionBlurTransition: React.FC<{
  frame: number;
  start: number;
  end: number;
  from: { x: number; y: number; scale?: number; opacity?: number };
  to: { x: number; y: number; scale?: number; opacity?: number };
  ease?: EaseFn;
  shutter?: number;
  children: React.ReactNode;
  style?: React.CSSProperties;
}> = ({ frame, start, end, from, to, ease = EASE.out, shutter = 0.45, children, style }) => {
  const at = (f: number) => progress(f, start, end, ease);
  const p = at(frame);
  const dp = (at(frame + 0.5) - at(frame - 0.5));
  const x = from.x + (to.x - from.x) * p;
  const y = from.y + (to.y - from.y) * p;
  const s = (from.scale ?? 1) + ((to.scale ?? 1) - (from.scale ?? 1)) * p;
  const o = (from.opacity ?? 1) + ((to.opacity ?? 1) - (from.opacity ?? 1)) * p;
  return (
    <MotionBlur vx={(to.x - from.x) * dp} vy={(to.y - from.y) * dp} shutter={shutter} style={style}>
      <div style={{ transform: `translate(${x}px, ${y}px) scale(${s})`, opacity: o }}>{children}</div>
    </MotionBlur>
  );
};
