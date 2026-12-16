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
} as const;

export type SoundId = keyof typeof SOUNDS;

/** Durations (in seconds) of each file — used to size audio sequences. */
export const SOUND_SECONDS: Record<SoundId, number> = {
  tickA: 0.07, tickB: 0.07, tickC: 0.07, tickLock: 0.5,
  whoosh: 0.85, whooshShort: 0.45, whooshDeep: 1.1,
  impact: 1.6, pop: 0.14, popHigh: 0.14, chime: 1.4, select: 0.9,
  riser: 1.0, outro: 2.6, bedVault: 11.2, bedCheckout: 10.2,
};

export type AudioMix = {
  /** 0–1 master gain. */
  master: number;
  /** 0–1 background rhythm level. */
  music: number;
  /** 0–1 sound-effects level. */
  sfx: number;
  muted: boolean;
};

/** Balanced for phone speakers: effects on top, rhythm bed underneath. */
export const DEFAULT_MIX: AudioMix = { master: 0.9, music: 0.55, sfx: 0.9, muted: false };
