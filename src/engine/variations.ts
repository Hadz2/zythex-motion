import type { AdId } from '../compositions/registry';
import { VAULT_LAUNCH } from '../config/vaultLaunch';

/** Preset variations of a template: same design, different default copy. Shown as protected originals. */
export type Variation = { id: string; templateId: AdId; number: string; title: string; props: Record<string, unknown>; renderFile: string };

export const VARIATIONS: Variation[] = [
  {
    id: 'TheVaultLaunch',
    templateId: 'TheVault',
    number: '01B',
    title: 'The Vault — Launch Offers',
    props: VAULT_LAUNCH as unknown as Record<string, unknown>,
    renderFile: 'renders/zythex-the-vault-launch-offers.mp4',
  },
];

export const variationById = (id?: string) => VARIATIONS.find((v) => v.id === id);
