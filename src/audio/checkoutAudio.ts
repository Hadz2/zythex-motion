import type { SoundEvent } from '../components/AudioManager';
import { CHECKOUT_BEATS as B } from '../animations/checkoutChoreography';

/** Sound map for "Checkout", keyed to the shared beat sheet. */
export function checkoutSoundEvents(productCount: number): SoundEvent[] {
  const ev: SoundEvent[] = [
    { frame: 0, sound: 'bedCheckout', bus: 'music', volume: 0.75, fadeOut: 30 },
    { frame: B.headline, sound: 'pop', volume: 0.45 },
    { frame: B.percent - 6, sound: 'whooshShort', volume: 0.5 },
    { frame: B.percent + 2, sound: 'impact', volume: 0.5 },
    { frame: B.off, sound: 'popHigh', volume: 0.45 },
    // Camera push-through
    { frame: B.push - 30, sound: 'riser', volume: 0.3 },
    { frame: B.push - 2, sound: 'whoosh', volume: 0.85 },
    { frame: B.cartIn + 6, sound: 'pop', volume: 0.5 },
    { frame: B.pill + 4, sound: 'popHigh', volume: 0.4 },
    { frame: B.panel.banner + 2, sound: 'whooshShort', volume: 0.3 },
  ];
  // Product/summary rows land one by one
  for (let i = 0; i < Math.min(3, productCount) + 2; i++) ev.push({ frame: B.panel.rows + i * B.panel.rowStep + 4, sound: i % 2 ? 'tickB' : 'tickA', volume: 0.3 });
  // Discount sequence
  ev.push({ frame: B.zoom, sound: 'whooshShort', volume: 0.45 });
  ev.push({ frame: B.panel.discount + 2, sound: 'pop', volume: 0.55 });
  ev.push({ frame: B.panel.strike[0], sound: 'whooshShort', volume: 0.25 });
  // Digit roll: ticks thin out as the counter eases into the new total
  const [c0, c1] = B.panel.count;
  for (const off of [0, 3, 6, 9, 13, 17, 22, 28, 35]) if (c0 + off < c1) ev.push({ frame: c0 + off, sound: 'tickC', volume: 0.22 });
  ev.push({ frame: B.panel.badge, sound: 'popHigh', volume: 0.55 });
  ev.push({ frame: B.panel.badge + 4, sound: 'chime', volume: 0.85 });
  // Kinetic type
  ev.push({ frame: B.cartOut - 2, sound: 'whoosh', volume: 0.75 });
  ev.push({ frame: B.line1, sound: 'whooshShort', volume: 0.4 });
  ev.push({ frame: B.line2, sound: 'impact', volume: 0.5 });
  ev.push({ frame: B.bag, sound: 'pop', volume: 0.55 });
  // Outro
  ev.push({ frame: B.kineticOut, sound: 'whooshShort', volume: 0.45 });
  ev.push({ frame: B.logo, sound: 'outro', volume: 0.95 });
  ev.push({ frame: B.disclosure, sound: 'select', volume: 0.2 });
  return ev;
}
