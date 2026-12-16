import { VAULT_TIMING as T } from '../config/vault';

/** Reveal/panel choreography for The Vault — shared by visuals AND audio. */
export const VAULT_BEATS = {
  dip: T.reveal.start, // anticipation squash
  lift: T.reveal.start + 6, // card lifts toward the viewer
  impact: T.reveal.start + 18, // impact + light ring
  morph: T.reveal.start + 22, // card → panel
  panelContent: T.reveal.start + 34,
} as const;

export type BannerSlot = { text: string; start: number; end: number };

/** Rotating banner schedule: quick in, hold, out; the last one holds until the outro. */
export function bannerSchedule(banners: string[]): BannerSlot[] {
  const first = VAULT_BEATS.panelContent + 26;
  const n = Math.max(1, banners.length);
  const step = Math.floor((T.outro.start - 4 - first) / n);
  return banners.map((text, i) => {
    const start = first + i * step;
    return { text, start, end: i === n - 1 ? T.outro.start - 4 : start + step - 8 };
  });
}
