import { CHECKOUT_TIMING as T } from '../config/checkout';
import type { CheckoutBeats } from '../components/CheckoutPanel';

/** Beat sheet for "Checkout" — shared by visuals AND audio so they never drift. */
export const CHECKOUT_BEATS = {
  headline: 6,
  percent: 16,
  off: 32,
  pushAnticipation: T.push.start - 8,
  push: T.push.start,
  cartIn: T.push.start + 20,
  pill: T.push.start + 36,
  panel: {
    banner: T.push.start + 34,
    rows: T.push.start + 46,
    rowStep: 9,
    discount: T.discount.start + 12,
    strike: [T.discount.start + 30, T.discount.start + 44],
    count: [T.discount.start + 34, T.discount.start + 72],
    badge: T.discount.start + 74,
  } satisfies CheckoutBeats,
  zoom: T.discount.start,
  cartOut: T.kinetic.start,
  line1: T.kinetic.start + 14,
  line2: T.kinetic.start + 23,
  bag: T.kinetic.start + 34,
  kineticOut: T.outro.start - 12,
  logo: T.outro.start - 6,
  headline2: T.outro.start + 16,
  supporting: T.outro.start + 34,
  disclosure: T.outro.start + 48,
} as const;
