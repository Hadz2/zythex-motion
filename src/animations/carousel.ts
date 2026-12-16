import { CAROUSEL, VAULT_TIMING } from '../config/vault';

/**
 * Deterministic carousel physics for "The Vault".
 *
 * x(f) is the distance (px) the strip has travelled to the LEFT at frame f.
 * The motion is assembled from four C¹-continuous phases:
 *
 *   1. wind-back   anticipation: strip eases a few px to the right (v: 0 → 0)
 *   2. launch      ease-in power curve  x = A·p^m              (v: 0 → vMax)
 *   3. coast-down  inertial decay       x = D·(1 − (1−p)^n)    (v: vMax → 0)
 *   4. settle      zero-velocity damped oscillator back from the overshoot
 *
 * Velocity is matched at the launch/coast boundary (A·m/Ta = D·n/Td) and
 * A, D are solved so the strip lands EXACTLY `travelCards` pitches away
 * (+ overshoot). The featured card is therefore pixel-aligned with the centre
 * indicator on the final frame, regardless of tuning values.
 */
export type CarouselGeometry = { cardWidth: number; gap: number; travelCards: number };
export type CarouselModel = {
  pitch: number;
  featuredIndex: number;
  vMax: number;
  /** Visual card scale relative to the designed 230×280 card. */
  cardScale: number;
  x: (f: number) => number;
  velocity: (f: number) => number;
  ticks: () => TickEvent[];
};

export type TickEvent = { frame: number; velocity: number; index: number };

const T = VAULT_TIMING;
const cache = new Map<string, CarouselModel>();

/** Build (memoised) physics for a given geometry. Studio tuning maps onto these values. */
export function makeCarousel(g: CarouselGeometry = { cardWidth: CAROUSEL.cardWidth, gap: CAROUSEL.gap, travelCards: CAROUSEL.travelCards }): CarouselModel {
  const key = `${g.cardWidth}|${g.gap}|${g.travelCards}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const PITCH = g.cardWidth + g.gap;
  const FEATURED_INDEX = g.travelCards;
  const Ta = T.accel.end - T.accel.start;
  const Td = T.decel.end - T.decel.start;
  const m = CAROUSEL.accelPower;
  const n = CAROUSEL.decelPower;
  const target = FEATURED_INDEX * PITCH;
  const landing = target + CAROUSEL.overshootPx;
  // −wb + A + D = landing,  D = A·m·Td / (Ta·n)
  const ratio = (m * Td) / (Ta * n);
  const A = (landing + CAROUSEL.windBackPx) / (1 + ratio);
  const D = A * ratio;

  const x = (f: number): number => {
    const wb = CAROUSEL.windBackPx;
    if (f <= T.windBack.start) return 0;
    if (f <= T.windBack.end) {
      const p = (f - T.windBack.start) / (T.windBack.end - T.windBack.start);
      return -wb * (0.5 - 0.5 * Math.cos(Math.PI * p)); // sine in-out, zero velocity at both ends
    }
    if (f <= T.accel.end) {
      const p = (f - T.accel.start) / Ta;
      return -wb + A * Math.pow(p, m);
    }
    if (f <= T.decel.end) {
      const p = (f - T.decel.start) / Td;
      return -wb + A + D * (1 - Math.pow(1 - p, n));
    }
    if (f <= T.settle.end) {
      // Zero-initial-velocity damped oscillator: x = o·e^(−kq)·(cos ωq + (k/ω) sin ωq)
      const q = (f - T.settle.start) / (T.settle.end - T.settle.start);
      const k = 6.2, w = Math.PI / 0.55;
      const o = CAROUSEL.overshootPx;
      const fade = 1 - Math.pow(q, 6); // guarantees exactly 0 at the final frame
      return target + o * Math.exp(-k * q) * (Math.cos(w * q) + (k / w) * Math.sin(w * q)) * fade;
    }
    return target;
  };
  const velocity = (f: number) => (x(f + 0.25) - x(f - 0.25)) / 0.5;

  /**
   * Frames at which a card gap passes the centre indicator — the ratchet
   * "ticks". Sampled at 1/20 frame so audio lands on the exact frame the
   * crossing is drawn.
   */
  let tickCache: TickEvent[] | null = null;
  const ticks = (): TickEvent[] => {
    if (tickCache) return tickCache;
    const out: TickEvent[] = [];
    const steps = 20;
    let prev = x(T.windBack.start);
    for (let s = T.windBack.start * steps + 1; s <= T.settle.end * steps; s++) {
      const f = s / steps;
      const xv = x(f);
      const a = Math.floor((prev - PITCH / 2) / PITCH);
      const b = Math.floor((xv - PITCH / 2) / PITCH);
      if (b > a && xv > PITCH / 2) {
        const frame = Math.round(f);
        const last = out[out.length - 1];
        if (!last || frame - last.frame >= 2) out.push({ frame, velocity: velocity(f), index: b });
      }
      prev = xv;
    }
    tickCache = out;
    return out;
  };

  const model: CarouselModel = { pitch: PITCH, featuredIndex: FEATURED_INDEX, vMax: (A * m) / Ta, cardScale: g.cardWidth / CAROUSEL.cardWidth, x, velocity, ticks };
  cache.set(key, model);
  return model;
}

/** Map studio tuning onto carousel geometry (all 1 → designed geometry). */
export function carouselFromTuning(t: { carouselSpeed: number; cardSize: number; cardSpacing: number }): CarouselModel {
  return makeCarousel({
    cardWidth: CAROUSEL.cardWidth * t.cardSize,
    gap: CAROUSEL.gap * t.cardSpacing,
    travelCards: Math.max(6, Math.round(CAROUSEL.travelCards * t.carouselSpeed)),
  });
}

const DEFAULT = makeCarousel();
export const PITCH = DEFAULT.pitch;
export const FEATURED_INDEX = DEFAULT.featuredIndex;
/** Peak velocity in px/frame (reached at the launch → coast boundary). */
export const V_MAX = DEFAULT.vMax;
export const carouselX = DEFAULT.x;
/** Signed velocity, px/frame (positive = moving left). */
export const carouselVelocity = DEFAULT.velocity;
export const computeTicks = DEFAULT.ticks;
