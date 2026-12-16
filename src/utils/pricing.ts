/**
 * Integer-cent pricing. No floating point touches a displayed price.
 */
export type PriceBreakdown = {
  subtotalCents: number;
  savingsCents: number;
  totalCents: number;
  percent: number;
};

/** Clamp to a whole percentage between 0 and 100. */
export const sanitizePercent = (p: number) => Math.min(100, Math.max(0, Math.round(Number.isFinite(p) ? p : 0)));

/**
 * Discount rounded half-up to the nearest cent, using integers only:
 *   9990 × 25 = 249 750 → (249 750 + 50) / 100 → 2498 cents
 */
export function computeBreakdown(pricesCents: number[], percent: number): PriceBreakdown {
  const pct = sanitizePercent(percent);
  const subtotalCents = pricesCents.reduce((sum, c) => sum + Math.max(0, Math.round(c)), 0);
  const savingsCents = Math.floor((subtotalCents * pct + 50) / 100);
  return { subtotalCents, savingsCents, totalCents: subtotalCents - savingsCents, percent: pct };
}

/** 7492 → "74.92" (with thousands separators). */
export function formatCents(cents: number, currency = '$'): string {
  const c = Math.round(cents);
  const neg = c < 0;
  const abs = Math.abs(c);
  const whole = Math.floor(abs / 100).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const frac = (abs % 100).toString().padStart(2, '0');
  return `${neg ? '−' : ''}${currency}${whole}.${frac}`;
}

/** Replace {pct} {subtotal} {savings} {total} tokens in editable copy. */
export function fillTemplate(text: string, b: PriceBreakdown, currency: string): string {
  return text
    .replaceAll('{pct}', String(b.percent))
    .replaceAll('{subtotal}', formatCents(b.subtotalCents, currency))
    .replaceAll('{savings}', formatCents(b.savingsCents, currency))
    .replaceAll('{total}', formatCents(b.totalCents, currency));
}
