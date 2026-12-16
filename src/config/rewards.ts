/**
 * Launch Case rewards, in the exact order of the live case (zythexlabs.com).
 * Artwork is the official card art from the website; card 09 is a COPY edited
 * in this project only (scripts/make-card-09.py) to read "BOGO + $800 Store
 * Credit". The live website is not modified.
 *
 * No probabilities, odds or weights are stored or shown anywhere.
 */
export type Rarity = 'Common' | 'Uncommon' | 'Rare' | 'Epic' | 'Legendary' | 'Mythic';

export type Reward = {
  id: string;
  title: string;
  rarity: Rarity;
  /** asset:<id>, URL or public path. */
  image: string;
  /** Does this reward include Buy-One-Get-One? Drives the BOGO-guarantee validation. */
  includesBogo: boolean;
};

export const RARITY_COLORS: Record<Rarity, string> = {
  Common: '#C9D3D6',
  Uncommon: '#7FE7D6',
  Rare: '#2BB3A6',
  Epic: '#A57BFF',
  Legendary: '#E2B95C',
  Mythic: '#45FFE6',
};

export const LAUNCH_REWARDS: Reward[] = [
  { id: 'r1', title: 'BOGO', rarity: 'Common', image: 'brand/rewards/01-bogo.webp', includesBogo: true },
  { id: 'r2', title: 'BOGO + Zythex H₂O', rarity: 'Common', image: 'brand/rewards/02-bogo-h2o.webp', includesBogo: true },
  { id: 'r3', title: 'BOGO + GHK-CU', rarity: 'Uncommon', image: 'brand/rewards/03-bogo-ghk-cu.webp', includesBogo: true },
  { id: 'r4', title: 'BOGO + Free Shipping', rarity: 'Uncommon', image: 'brand/rewards/04-bogo-shipping.webp', includesBogo: true },
  { id: 'r5', title: 'BOGO + Free Shipping + Zythex H₂O', rarity: 'Rare', image: 'brand/rewards/05-bogo-shipping-h2o.webp', includesBogo: true },
  { id: 'r6', title: 'BOGO + Free Shipping + GHK-CU', rarity: 'Rare', image: 'brand/rewards/06-bogo-shipping-ghk-cu.webp', includesBogo: true },
  { id: 'r7', title: 'BOGO + 25% OFF', rarity: 'Epic', image: 'brand/rewards/07-bogo-25.webp', includesBogo: true },
  { id: 'r8', title: 'BOGO + 50% OFF', rarity: 'Legendary', image: 'brand/rewards/08-bogo-50.webp', includesBogo: true },
  { id: 'r9', title: 'BOGO + $800 Store Credit', rarity: 'Mythic', image: 'brand/rewards/09-bogo-credit-800.webp', includesBogo: true },
];

/**
 * Snapshot of the LIVE website's Launch Case rewards (read-only reference,
 * captured from the site's public JS on 2026-12-16). Used only to warn when the
 * advertisement and the live promotion disagree. Probabilities intentionally omitted.
 */
export const LIVE_SITE_SNAPSHOT = {
  capturedOn: '2026-12-16',
  source: 'zythexlabs.com — Launch Case configuration (public site script)',
  rewards: [
    { title: 'BOGO', includesBogo: true },
    { title: 'BOGO + Zythex H₂O', includesBogo: true },
    { title: 'BOGO + GHK-CU', includesBogo: true },
    { title: 'BOGO + Free Shipping', includesBogo: true },
    { title: 'BOGO + Free Shipping + Zythex H₂O', includesBogo: true },
    { title: 'BOGO + Free Shipping + GHK-CU', includesBogo: true },
    { title: 'BOGO + 25% OFF', includesBogo: true },
    { title: 'BOGO + 50% OFF', includesBogo: true },
    { title: '$800 Store Credit', includesBogo: false },
  ],
};
