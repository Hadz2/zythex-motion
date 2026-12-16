import type React from 'react';
import { CHECKOUT_TIMING, DEFAULT_CHECKOUT } from '../config/checkout';
import { DEFAULT_VAULT, VAULT_TIMING } from '../config/vault';
import { TheVault } from './TheVault';
import { Checkout } from './Checkout';
import { LaunchCase } from './LaunchCase/LaunchCase';
import { DEFAULT_LAUNCH, LAUNCH_TIMING } from './LaunchCase/config';

/**
 * Single source of truth for every advertisement: used by the Remotion
 * root (rendering) AND the preview dashboard (Player). Add a variation by
 * adding an entry with different defaultProps.
 */
export const ADS = [
  {
    id: 'TheVault',
    number: '01',
    title: 'The Vault',
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    component: TheVault as React.FC<any>,
    durationInFrames: VAULT_TIMING.duration,
    defaultProps: DEFAULT_VAULT,
    renderFile: 'renders/zythex-the-vault.mp4',
  },
  {
    id: 'Checkout',
    number: '02',
    title: 'Checkout',
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    component: Checkout as React.FC<any>,
    durationInFrames: CHECKOUT_TIMING.duration,
    defaultProps: DEFAULT_CHECKOUT,
    renderFile: 'renders/zythex-checkout.mp4',
  },
  {
    id: 'LaunchCase',
    number: '03',
    title: 'The Launch Case',
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    component: LaunchCase as React.FC<any>,
    durationInFrames: LAUNCH_TIMING.duration,
    defaultProps: DEFAULT_LAUNCH,
    renderFile: 'renders/zythex-launch-case.mp4',
  },
] as const;

export type AdId = (typeof ADS)[number]['id'];
