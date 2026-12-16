import { Easing } from 'remotion';

/**
 * Custom cubic-bezier curves — the motion "personality" of the brand.
 * Named after what they feel like rather than the maths.
 */
export const EASE = {
  /** Default UI ease-out — quick start, long elegant settle. */
  out: Easing.bezier(0.16, 1, 0.3, 1),
  /** Softer ease-out for large elements. */
  outSoft: Easing.bezier(0.25, 0.85, 0.35, 1),
  /** Strong in-out for camera moves. */
  inOut: Easing.bezier(0.65, 0, 0.35, 1),
  /** Gentle in-out. */
  inOutSoft: Easing.bezier(0.45, 0, 0.25, 1),
  /** Accelerating exit — things leaving frame. */
  in: Easing.bezier(0.55, 0, 0.85, 0.35),
  /** Hard acceleration — camera pushes / whip pans. */
  inStrong: Easing.bezier(0.7, 0, 0.95, 0.4),
  /** Overshooting ease-out (back) for typographic pops. */
  back: Easing.bezier(0.34, 1.45, 0.64, 1),
  /** Linear helper. */
  linear: (t: number) => t,
} as const;

export type EaseFn = (t: number) => number;
