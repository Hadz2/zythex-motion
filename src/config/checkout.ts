import { DEFAULT_BRAND, type BrandSettings } from './brand';
import { DEFAULT_MIX, type AudioMix } from './audio';
import { sec } from './video';

/**
 * ADVERTISEMENT 02 — CHECKOUT
 * All copy and prices are DEMONSTRATION CONTENT until approved.
 * Prices are integer cents. Template tokens available in copy:
 *   {pct}  {subtotal}  {savings}  {total}
 */

export type Product = { name: string; detail: string; priceCents: number };

export type CheckoutProps = {
  brand: BrandSettings;
  audio: AudioMix;
  hook: { headline: string; off: string };
  /** Whole-number discount percentage (0–100). */
  discountPercent: number;
  /** Currency symbol shown before prices. */
  currency: string;
  pill: string;
  notification: string;
  products: Product[];
  discountLabel: string;
  savingsBadge: string;
  closing: { line1: string; line2: string };
  outro: { headline: string; supporting: string; disclosure: string };
};

export const DEFAULT_CHECKOUT: CheckoutProps = {
  brand: DEFAULT_BRAND,
  audio: DEFAULT_MIX,
  hook: { headline: 'NEW TO ZYTHEX?', off: 'OFF' },
  discountPercent: 25,
  currency: '$',
  pill: 'New customer offer',
  notification: 'Welcome offer: {pct}% off your first order',
  products: [
    { name: 'Product One', detail: 'Placeholder · Qty 1', priceCents: 3995 },
    { name: 'Product Two', detail: 'Placeholder · Qty 1', priceCents: 5995 },
  ],
  discountLabel: 'Welcome offer ({pct}%)',
  savingsBadge: 'You save {savings}',
  closing: { line1: 'FIRST ORDER', line2: '{pct}% OFF' },
  outro: {
    headline: '{pct}% off\nyour first order',
    supporting: 'Shop the range at Zythex Labs',
    disclosure: 'Illustrative demonstration. Offer eligibility, terms and duration to be confirmed. Placeholder disclosure.',
  },
};

/** Scene timing (frames @ 60 fps). Total: 10.00 s. */
export const CHECKOUT_TIMING = {
  duration: sec(10),
  hook: { start: 0, end: sec(1.5) },
  push: { start: sec(1.5), end: sec(2.3) },
  cart: { start: sec(2.3), end: sec(3.8) },
  discount: { start: sec(3.8), end: sec(5.5) },
  kinetic: { start: sec(5.5), end: sec(7.2) },
  outro: { start: sec(7.2), end: sec(10) },
} as const;
