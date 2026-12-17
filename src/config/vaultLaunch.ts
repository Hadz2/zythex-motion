import { DEFAULT_VAULT, type VaultProps } from './vault';

/**
 * VARIATION 01B — THE VAULT · LAUNCH OFFERS
 * Same design, motion and sound as The Vault; only the copy changes to the
 * Launch Case rewards (config/rewards.ts). Card colours follow reward rarity
 * (Common silver · Uncommon emerald · Rare blue · Epic purple · Legendary gold).
 *
 * The carousel lands on BOGO, the reward every case includes, so the ad never
 * suggests the viewer has won the top reward. The top reward is only mentioned
 * as "not guaranteed". Like 03, this claims every case includes BOGO: keep it
 * in draft until the live website rewards match (reward 9 currently lacks BOGO).
 */
export const VAULT_LAUNCH: VaultProps = {
  ...DEFAULT_VAULT,
  kicker: 'The Launch Case',
  cards: [
    { theme: 'silver', label: 'Common', value: 'BOGO', unit: 'BUY 1 GET 1', note: 'Every case' },
    { theme: 'silver', label: 'Common', value: 'BOGO', unit: '+ H₂O', note: 'Zythex H₂O' },
    { theme: 'emerald', label: 'Uncommon', value: 'BOGO', unit: '+ GHK-CU', note: 'GHK-Cu' },
    { theme: 'emerald', label: 'Uncommon', value: 'BOGO', unit: '+ FREE SHIP', note: 'Free shipping' },
    { theme: 'blue', label: 'Rare', value: 'BOGO', unit: '+ SHIP + H₂O', note: 'Free shipping + H₂O' },
    { theme: 'blue', label: 'Rare', value: 'BOGO', unit: '+ SHIP + GHK', note: 'Free shipping + GHK-Cu' },
    { theme: 'purple', label: 'Epic', value: 'BOGO', unit: '+ 25% OFF', note: 'Epic reward' },
    { theme: 'gold', label: 'Legendary', value: 'BOGO', unit: '+ 50% OFF', note: 'Legendary reward' },
  ],
  featured: { theme: 'featured', label: 'Every case', value: 'BOGO', unit: 'INCLUDED', note: 'The Launch Case' },
  panel: {
    header: 'The Launch Case',
    headline: ['*BOGO*', 'IN _EVERY_', '_CASE_'],
    supporting: 'Top reward: BOGO + $800 credit · not guaranteed',
  },
  banners: ['Every case includes BOGO', 'Top reward not guaranteed', 'Terms & conditions apply'],
  outroTagline: 'The Launch Case',
};
