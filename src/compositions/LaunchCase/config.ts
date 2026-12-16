import { DEFAULT_BRAND, type BrandSettings } from '../../config/brand';
import { DEFAULT_MIX, type AudioMix } from '../../config/audio';
import { LAUNCH_REWARDS, type Reward } from '../../config/rewards';
import { DEFAULT_PROMOTION, type PromotionInfo } from '../../config/promotions';

/**
 * "03 — The Launch Case" — 1080×1920 @ 60fps, 15 s.
 *
 * Copy supports the shared markup: _aqua_ and *gold* highlight words.
 */
export type LaunchCaseProps = {
  brand: BrandSettings;
  /** Launch Case palette (from the live case config: shell #063937, glow #45ffe6). */
  caseColors: { shell: string; glow: string; gold: string; background: string };
  hook: { lines: string[] };
  bogo: { lines: string[] };
  anticipation: { lines: string[] };
  caseScene: {
    /** Official open-case artwork split into layers by scripts/make-case-layers.py. */
    bodyImage: string;
    lidInnerImage: string;
    lidTopImage: string;
    latchLeftImage: string;
    latchRightImage: string;
  };
  rewards: { header: string; items: Reward[] };
  grand: {
    kicker: string;
    lineTop: string;
    plus: string;
    amount: string;
    lineBottom: string;
    note: string;
    /** Which reward (index) is presented as the top reward. */
    rewardIndex: number;
  };
  outro: { title: string; tagline: string; closing: string; terms: string };
  /** The ad states "Every case includes BOGO" — drives validation. */
  claimsBogoGuaranteed: boolean;
  promotion: PromotionInfo;
  audio: AudioMix;
};

export const LAUNCH_COLORS = {
  shell: '#063937',
  glow: '#45FFE6',
  gold: '#E2B95C',
  background: '#021B1D',
};

export const DEFAULT_LAUNCH: LaunchCaseProps = {
  brand: DEFAULT_BRAND,
  caseColors: LAUNCH_COLORS,
  hook: { lines: ['THE _WORST_', 'YOU CAN WIN?'] },
  bogo: { lines: ['BUY ONE', 'GET ONE', 'FREE.'] },
  anticipation: { lines: ["AND THAT'S", 'JUST THE', '_BEGINNING._'] },
  caseScene: {
    bodyImage: 'brand/case/layers/body.webp',
    lidInnerImage: 'brand/case/layers/lid-inner.webp',
    lidTopImage: 'brand/case/layers/lid-top.webp',
    latchLeftImage: 'brand/case/layers/latch-l.webp',
    latchRightImage: 'brand/case/layers/latch-r.webp',
  },
  rewards: { header: 'EVERY REWARD INCLUDES _BOGO_', items: LAUNCH_REWARDS },
  grand: {
    kicker: 'TOP REWARD',
    lineTop: 'BOGO',
    plus: '+',
    amount: '$800',
    lineBottom: 'STORE CREDIT',
    note: 'Possible top reward. Not guaranteed.',
    rewardIndex: 8,
  },
  outro: {
    title: 'THE LAUNCH CASE',
    tagline: 'EVERY CASE INCLUDES _BOGO._',
    closing: 'zythexlabs.com',
    terms: 'Rewards vary by case. The top reward is not guaranteed.',
  },
  claimsBogoGuaranteed: true,
  promotion: DEFAULT_PROMOTION,
  audio: DEFAULT_MIX,
};

/** Scene boundaries in frames (60fps). */
export const LAUNCH_TIMING = {
  hook: { start: 0, end: 108 },
  bogo: { start: 108, end: 216 },
  anticipation: { start: 216, end: 300 },
  caseOpen: { start: 300, end: 468 },
  rewards: { start: 468, end: 600 },
  grand: { start: 600, end: 750 },
  outro: { start: 750, end: 900 },
  duration: 900,
} as const;

/** Key beats inside the scenes. */
export const LAUNCH_BEATS = {
  freeHit: 130,
  caseForward: 296,
  latchL: 352,
  latchR: 358,
  lidStart: 366,
  lidOpen: 400,
  cardsStart: 398,
  cardsEnd: 468,
  gridSettle: 500,
  grandHit: 618,
};
