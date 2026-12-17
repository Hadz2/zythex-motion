/** Sound library — every file is synthesised by scripts/generate-sounds.mjs. */
export const SOUNDS = {
  tickA: 'sounds/tick-a.wav',
  tickB: 'sounds/tick-b.wav',
  tickC: 'sounds/tick-c.wav',
  tickLock: 'sounds/tick-lock.wav',
  whoosh: 'sounds/whoosh.wav',
  whooshShort: 'sounds/whoosh-short.wav',
  whooshDeep: 'sounds/whoosh-deep.wav',
  impact: 'sounds/impact.wav',
  pop: 'sounds/pop.wav',
  popHigh: 'sounds/pop-high.wav',
  chime: 'sounds/chime.wav',
  select: 'sounds/select.wav',
  riser: 'sounds/riser.wav',
  outro: 'sounds/outro.wav',
  bedVault: 'sounds/bed-vault.wav',
  bedCheckout: 'sounds/bed-checkout.wav',
  // Launch Case
  unlock: 'sounds/unlock.wav',
  lidOpen: 'sounds/lid-open.wav',
  swishA: 'sounds/swish-a.wav',
  swishB: 'sounds/swish-b.wav',
  shimmer: 'sounds/shimmer.wav',
  rewardReveal: 'sounds/reward-reveal.wav',
  deepImpact: 'sounds/deep-impact.wav',
  riserLong: 'sounds/riser-long.wav',
  bedLaunch: 'sounds/bed-launch.wav',
} as const;

export type SoundId = keyof typeof SOUNDS;

/** Durations (in seconds) of each file — used to size audio sequences. */
export const SOUND_SECONDS: Record<SoundId, number> = {
  tickA: 0.07, tickB: 0.07, tickC: 0.07, tickLock: 0.5,
  whoosh: 0.85, whooshShort: 0.45, whooshDeep: 1.1,
  impact: 1.6, pop: 0.14, popHigh: 0.14, chime: 1.4, select: 0.9,
  riser: 1.0, outro: 2.6, bedVault: 11.2, bedCheckout: 10.2,
  unlock: 0.7, lidOpen: 1.3, swishA: 0.38, swishB: 0.38, shimmer: 1.9,
  rewardReveal: 2.6, deepImpact: 2.6, riserLong: 1.5, bedLaunch: 15.2,
};

/** Per-track overrides applied by the editing studio. Empty = designed mix. */
export type TrackSetting = {
  volume?: number;
  muted?: boolean;
  /** Timing nudge in milliseconds (+ later, − earlier). */
  offsetMs?: number;
  /** Replacement audio (asset:<id>, URL or public path). */
  src?: string | null;
};

export type AudioMix = {
  /** 0–1 master gain. */
  master: number;
  /** 0–1 background rhythm level. */
  music: number;
  /** 0–1 sound-effects level. */
  sfx: number;
  muted: boolean;
  /** Optional per-track settings (studio). */
  tracks?: Record<string, TrackSetting | undefined>;
};

/** Balanced for phone speakers: effects on top, rhythm bed underneath. */
export const DEFAULT_MIX: AudioMix = { master: 0.9, music: 0.55, sfx: 0.9, muted: false };

/** Track ids for ads whose events predate track tagging (keeps their code untouched). */
export const SOUND_TRACK: Partial<Record<SoundId, string>> = {
  bedVault: 'music', bedCheckout: 'music', bedLaunch: 'music',
  tickA: 'ticks', tickB: 'ticks', tickC: 'ticks', tickLock: 'ticks',
  whoosh: 'whoosh', whooshShort: 'whoosh', whooshDeep: 'whoosh',
  impact: 'impact', deepImpact: 'impact',
  pop: 'ui', popHigh: 'ui', select: 'ui',
  chime: 'chime', riser: 'riser', riserLong: 'riser', outro: 'outro',
};
