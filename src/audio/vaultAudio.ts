import type { SoundEvent } from '../components/AudioManager';
import { VAULT_TIMING as T } from '../config/vault';
import { makeCarousel, type CarouselModel } from '../animations/carousel';
import { bannerSchedule, VAULT_BEATS } from '../animations/vaultChoreography';

/**
 * Sound map for "The Vault". Ticks are derived from the SAME physics function
 * that draws the carousel, so every click lands on the frame a card gap
 * crosses the indicator.
 */
export function vaultSoundEvents(banners: string[], model: CarouselModel = makeCarousel()): SoundEvent[] {
  const B = VAULT_BEATS;
  const ev: SoundEvent[] = [];
  ev.push({ frame: 0, sound: 'bedVault', bus: 'music', volume: 0.8, fadeOut: 30 });
  ev.push({ frame: 0, sound: 'whooshDeep', volume: 0.55 });
  ev.push({ frame: T.stripIn.start - 6, sound: 'whoosh', volume: 0.7 });
  ev.push({ frame: T.windBack.start + 4, sound: 'tickLock', volume: 0.25 });

  // Ratchet ticks: louder + lower as the strip slows (each one more "readable")
  const variants = ['tickA', 'tickB', 'tickC'] as const;
  for (const t of model.ticks()) {
    const speed = Math.min(1, Math.abs(t.velocity) / model.vMax);
    ev.push({ frame: t.frame, sound: variants[t.index % 3], volume: 0.55 + 0.4 * (1 - speed) });
  }

  // Build into the reveal
  ev.push({ frame: T.decel.end - 50, sound: 'riser', volume: 0.35 });
  ev.push({ frame: T.decel.end, sound: 'tickLock', volume: 0.95 }); // card locks at max overshoot
  ev.push({ frame: B.dip, sound: 'select', volume: 0.8 });
  ev.push({ frame: B.impact, sound: 'impact', volume: 0.72 });
  ev.push({ frame: B.impact + 2, sound: 'whooshShort', volume: 0.45 });

  // Panel + banners
  ev.push({ frame: B.panelContent, sound: 'pop', volume: 0.4 });
  for (const slot of bannerSchedule(banners)) {
    ev.push({ frame: slot.start - 2, sound: 'whooshShort', volume: 0.38 });
    ev.push({ frame: slot.start + 5, sound: 'popHigh', volume: 0.35 });
  }

  // Outro
  ev.push({ frame: T.outro.start, sound: 'whoosh', volume: 0.6 });
  ev.push({ frame: T.outro.start + 20, sound: 'outro', volume: 0.95 });
  return ev;
}
