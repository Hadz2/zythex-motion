import { carouselX, carouselVelocity, computeTicks, V_MAX, PITCH, FEATURED_INDEX } from '../src/animations/carousel.ts';
console.log('pitch', PITCH, 'featured', FEATURED_INDEX, 'vMax px/frame', V_MAX.toFixed(2));
for (const f of [78, 90, 96, 120, 149, 150, 151, 200, 250, 280, 296, 297, 300, 305, 309, 315, 320]) console.log(f, carouselX(f).toFixed(2), carouselVelocity(f).toFixed(2));
const t = computeTicks();
console.log('ticks', t.length, t.map((x) => x.frame).join(','));
