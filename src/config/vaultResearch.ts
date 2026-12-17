import { DEFAULT_VAULT, type VaultProps } from './vault';

/**
 * VARIATION 01C — THE VAULT · RESEARCH
 * Same design and motion as The Vault, with neutral store copy: no rarity tiers, no
 * chance mechanics, no compound names, no water. Points viewers to the lab reports
 * (zythexlabs.com/#certificates) rather than checkout.
 *
 * Audio: same music bed and carousel ticks; the bass hit and the pops are muted
 * (per-track mix), ticks are softer.
 *
 * CONFIRM BEFORE PUBLISHING: "BOGO on your order" must match a store-wide offer that
 * is live at the time (not only a Launch Case reward).
 */
export const VAULT_RESEARCH: VaultProps = {
  ...DEFAULT_VAULT,
  audio: { ...DEFAULT_VAULT.audio, tracks: { impact: { muted: true }, ui: { muted: true }, ticks: { volume: 0.7 } } },
  kicker: 'Zythex Labs',
  cards: [
    { theme: 'silver', label: 'Offer', value: 'BOGO', unit: 'BUY 1 GET 1', note: 'Zythex Labs' },
    { theme: 'emerald', label: 'Documentation', value: 'LAB', unit: 'REPORTS', note: 'Matched by lot' },
    { theme: 'blue', label: 'Research use', value: 'RUO', unit: 'ONLY', note: 'Not for human use' },
    { theme: 'aqua', label: 'Laboratory', value: 'IN VITRO', unit: 'RESEARCH', note: 'Lab use only' },
  ],
  featured: { theme: 'featured', label: 'Zythex Labs', value: 'BOGO', unit: 'BUY 1 GET 1', note: 'On your order' },
  panel: {
    header: 'Zythex Labs',
    headline: ['*BOGO*', 'ON YOUR', '_ORDER_'],
    supporting: 'For in-vitro laboratory research only.',
  },
  banners: ['Research use only', 'Lab reports matched by lot', 'View lab reports at zythexlabs.com'],
  outroTagline: 'Lab reports at zythexlabs.com',
};
