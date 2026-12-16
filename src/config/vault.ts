import { DEFAULT_BRAND, type BrandSettings } from './brand';
import { DEFAULT_MIX, type AudioMix } from './audio';
import { sec } from './video';

/**
 * ADVERTISEMENT 01 — THE VAULT
 * Every word on screen and every scene boundary lives in this file.
 * Copy is DEMONSTRATION CONTENT — replace with approved promotional terms.
 */

export type CardTheme = 'silver' | 'emerald' | 'blue' | 'purple' | 'aqua' | 'gold' | 'featured';

export type CardContent = {
  theme: CardTheme;
  /** Small uppercase category label. */
  label: string;
  /** Large promotional text (line 1). */
  value: string;
  /** Large promotional text (line 2). */
  unit: string;
  /** Small qualifier above the accent bar. */
  note: string;
};

export type VaultProps = {
  brand: BrandSettings;
  audio: AudioMix;
  /** Small label above the carousel. */
  kicker: string;
  /** Cards cycle in this order through the carousel. */
  cards: CardContent[];
  /** The card the carousel lands on. */
  featured: CardContent;
  panel: {
    header: string;
    /** `*word*` = gold highlight, `_word_` = aqua highlight. One entry per line. */
    headline: string[];
    supporting: string;
  };
  /** Rotating information banners under the panel. */
  banners: string[];
  /** Optional line under the outro logo (empty = hidden). */
  outroTagline: string;
};

export const DEFAULT_VAULT: VaultProps = {
  brand: DEFAULT_BRAND,
  audio: DEFAULT_MIX,
  kicker: 'Offers at Zythex',
  cards: [
    { theme: 'silver', label: 'Sitewide', value: '10%', unit: 'OFF', note: 'Select items' },
    { theme: 'emerald', label: 'Bundles', value: '15%', unit: 'OFF', note: 'Bundle offer' },
    { theme: 'blue', label: 'Members', value: 'EARLY', unit: 'ACCESS', note: 'Member offer' },
    { theme: 'purple', label: 'Restock', value: 'NEW', unit: 'DROPS', note: 'New arrivals' },
    { theme: 'aqua', label: 'Seasonal', value: '20%', unit: 'OFF', note: 'Seasonal offer' },
    { theme: 'gold', label: 'Loyalty', value: '2×', unit: 'POINTS', note: 'Loyalty offer' },
  ],
  featured: { theme: 'featured', label: 'Featured', value: '25%', unit: 'OFF', note: 'First order' },
  panel: {
    header: 'Featured offer',
    headline: ['*25%* OFF', 'YOUR _FIRST_', '_ORDER_'],
    supporting: 'Available to new Zythex Labs customers.',
  },
  banners: ['First order only', 'Discount applied at checkout', 'Terms & conditions apply'],
  outroTagline: '',
};

/** Scene timing (frames @ 60 fps). Total: 11.00 s. */
export const VAULT_TIMING = {
  duration: sec(11),
  intro: { start: 0, end: sec(0.75) },
  stripIn: { start: sec(0.75), end: sec(1.35) },
  windBack: { start: sec(1.3), end: sec(1.6) },
  accel: { start: sec(1.6), end: sec(2.5) },
  decel: { start: sec(2.5), end: sec(4.95) },
  settle: { start: sec(4.95), end: sec(5.25) },
  reveal: { start: sec(5.2), end: sec(6.2) },
  panel: { start: sec(6.2), end: sec(9.5) },
  outro: { start: sec(9.5), end: sec(11) },
} as const;

/** Carousel geometry & physics. */
export const CAROUSEL = {
  cardWidth: 230,
  cardHeight: 280,
  gap: 18,
  /** How many card pitches the strip travels before landing on the featured card. */
  travelCards: 18,
  /** Backward "wind-up" before launch (anticipation), px. */
  windBackPx: 26,
  /** Overshoot past the indicator before settling back, px (spec: 6–10). */
  overshootPx: 8,
  /** Acceleration curve exponent (ease-in power). */
  accelPower: 2.4,
  /** Deceleration curve exponent — higher = longer, more readable tail. */
  decelPower: 2.7,
  /** Vertical centre of the strip. */
  centerY: 1000,
} as const;
