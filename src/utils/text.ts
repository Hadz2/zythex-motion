/**
 * Deterministic font-size fitting (no DOM measurement, so render == preview).
 * Approximate advance widths for Switzer Black, in em.
 */
const ADVANCE: Record<string, number> = { '%': 0.86, ' ': 0.26, '.': 0.3, ',': 0.3, '?': 0.6, '!': 0.32, '$': 0.62, '×': 0.6, I: 0.32, M: 0.86, W: 0.95 };

export function textWidthEm(text: string, letterSpacingEm = 0): number {
  let w = 0;
  for (const ch of text) {
    if (ADVANCE[ch] !== undefined) w += ADVANCE[ch];
    else if (/[0-9]/.test(ch)) w += 0.62;
    else if (/[A-Z]/.test(ch)) w += 0.7;
    else w += 0.56;
    w += letterSpacingEm;
  }
  return w;
}

export function fitFontSize(text: string, maxWidth: number, maxSize: number, letterSpacingEm = 0): number {
  const em = textWidthEm(text, letterSpacingEm);
  return Math.floor(Math.min(maxSize, maxWidth / Math.max(0.5, em)));
}
