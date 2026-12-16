import { interpolate, spring, type SpringConfig } from 'remotion';
import { EASE, type EaseFn } from './easings';
import { getTuning } from '../engine/tuning';
import { VIDEO } from '../config/video';

/** 0→1 progress between two frames with an easing curve (clamped). */
export function progress(frame: number, start: number, end: number, ease: EaseFn = EASE.out): number {
  if (end <= start) return frame >= end ? 1 : 0;
  return ease(interpolate(frame, [start, end], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }));
}

/** Map a frame range to an output range with easing (clamped). */
export function tween(frame: number, start: number, end: number, from: number, to: number, ease: EaseFn = EASE.out): number {
  return from + (to - from) * progress(frame, start, end, ease);
}

/** Named spring personalities. */
export const SPRINGS = {
  /** Snappy UI entrance with a small overshoot. */
  pop: { damping: 13, stiffness: 180, mass: 0.7 } satisfies Partial<SpringConfig>,
  /** Controlled, premium settle — barely perceptible overshoot. */
  settle: { damping: 20, stiffness: 140, mass: 0.9 } satisfies Partial<SpringConfig>,
  /** Bigger, heavier object (panels). */
  heavy: { damping: 18, stiffness: 90, mass: 1.1 } satisfies Partial<SpringConfig>,
  /** Bouncy badge. */
  bouncy: { damping: 9, stiffness: 160, mass: 0.6 } satisfies Partial<SpringConfig>,
  /** No overshoot. */
  smooth: { damping: 200, stiffness: 120, mass: 1 } satisfies Partial<SpringConfig>,
};

/**
 * Spring that starts at `start` frame. Returns 0 before start.
 * Always evaluated at the design frame rate (60 fps) so springs keep their
 * timing when the studio exports at 30 fps through time-remapping.
 * Studio tuning: `spring` scales stiffness, `bounce` divides damping (1 = designed).
 */
export function springAt(
  frame: number,
  start: number,
  _fps: number,
  config: Partial<SpringConfig> = SPRINGS.settle,
  durationInFrames?: number,
): number {
  if (frame < start) return 0;
  const t = getTuning();
  const cfg = t.spring === 1 && t.bounce === 1 ? config : { ...config, stiffness: (config.stiffness ?? 100) * t.spring, damping: (config.damping ?? 10) / t.bounce };
  return spring({ frame: frame - start, fps: VIDEO.fps, config: cfg, durationInFrames });
}

/** Start frame for the i-th item in a staggered group. */
export const stagger = (start: number, index: number, step: number) => start + index * step;

/** Linear interpolation. */
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/**
 * Numerical derivative (px / frame) of any frame-driven position function —
 * used for velocity-dependent motion blur.
 */
export const velocityOf = (fn: (f: number) => number, frame: number, h = 0.5) => (fn(frame + h) - fn(frame - h)) / (2 * h);
