import type { SoundEvent } from '../components/AudioManager';
import { LAUNCH_BEATS as B, LAUNCH_TIMING as T } from '../compositions/LaunchCase/config';

/** Independent, individually adjustable sound tracks of the Launch Case ad. */
export const LAUNCH_TRACKS = [
  { id: 'music', label: 'Music bed' },
  { id: 'whoosh', label: 'Whooshes & transitions' },
  { id: 'impact', label: 'Bass hits' },
  { id: 'riser', label: 'Riser' },
  { id: 'unlock', label: 'Latch unlock' },
  { id: 'lid', label: 'Lid opening' },
  { id: 'cards', label: 'Card swishes' },
  { id: 'shimmer', label: 'Shimmer' },
  { id: 'reveal', label: 'Reward reveal' },
  { id: 'ui', label: 'Word pops' },
  { id: 'outro', label: 'Logo sting' },
] as const;

export function launchSoundEvents(cardCount = 9): SoundEvent[] {
  const ev: SoundEvent[] = [];
  ev.push({ frame: 0, sound: 'bedLaunch', bus: 'music', volume: 0.78, fadeOut: 40, track: 'music' });
  // Hook — no silent opening: a deep whoosh and word pops from frame 0
  ev.push({ frame: 0, sound: 'whooshDeep', volume: 0.45, track: 'whoosh' });
  [2, 12, 22, 30].forEach((f, i) => ev.push({ frame: f, sound: i % 2 ? 'pop' : 'popHigh', volume: 0.32, track: 'ui' }));
  // BOGO reveal
  ev.push({ frame: T.bogo.start - 8, sound: 'whoosh', volume: 0.6, track: 'whoosh' });
  ev.push({ frame: T.bogo.start + 2, sound: 'pop', volume: 0.35, track: 'ui' });
  ev.push({ frame: T.bogo.start + 11, sound: 'pop', volume: 0.35, track: 'ui' });
  ev.push({ frame: B.freeHit, sound: 'impact', volume: 0.62, track: 'impact' });
  ev.push({ frame: B.freeHit + 12, sound: 'shimmer', volume: 0.35, track: 'shimmer' });
  // Anticipation riser into the case
  ev.push({ frame: T.anticipation.start - 6, sound: 'whooshShort', volume: 0.45, track: 'whoosh' });
  ev.push({ frame: T.anticipation.start, sound: 'riserLong', volume: 0.5, track: 'riser' });
  // Case
  ev.push({ frame: B.caseForward, sound: 'whooshDeep', volume: 0.5, track: 'whoosh' });
  ev.push({ frame: B.latchL, sound: 'unlock', volume: 0.7, track: 'unlock' });
  ev.push({ frame: B.latchR, sound: 'unlock', volume: 0.6, track: 'unlock' });
  ev.push({ frame: B.lidStart - 2, sound: 'lidOpen', volume: 0.75, track: 'lid' });
  for (let i = 0; i < cardCount; i += 2) ev.push({ frame: B.cardsStart + i * 4 + 2, sound: i % 4 ? 'swishB' : 'swishA', volume: 0.38, track: 'cards' });
  ev.push({ frame: B.cardsStart + 30, sound: 'shimmer', volume: 0.4, track: 'shimmer' });
  // Rewards grid
  ev.push({ frame: T.rewards.start - 2, sound: 'whooshShort', volume: 0.5, track: 'whoosh' });
  ev.push({ frame: 520, sound: 'shimmer', volume: 0.3, track: 'shimmer' });
  // Grand reward
  ev.push({ frame: T.grand.start - 10, sound: 'rewardReveal', volume: 0.55, track: 'reveal' });
  ev.push({ frame: B.grandHit, sound: 'deepImpact', volume: 0.6, track: 'impact' });
  ev.push({ frame: B.grandHit + 16, sound: 'shimmer', volume: 0.35, track: 'shimmer' });
  // Outro
  ev.push({ frame: T.outro.start - 8, sound: 'whoosh', volume: 0.45, track: 'whoosh' });
  ev.push({ frame: T.outro.start + 2, sound: 'outro', volume: 0.75, track: 'outro' });
  return ev;
}
