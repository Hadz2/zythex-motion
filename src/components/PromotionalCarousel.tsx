import React from 'react';
import type { BrandColors } from '../config/brand';
import type { CardContent } from '../config/vault';
import { CAROUSEL } from '../config/vault';
import { VIDEO } from '../config/video';
import { makeCarousel, type CarouselModel } from '../animations/carousel';
import { PromotionalCard } from './PromotionalCard';
import { MotionBlur } from './MotionBlurTransition';

/** Per-card depth treatment shared with the morphing featured card. */
export function cardDepth(dx: number) {
  const n = Math.min(1, Math.abs(dx) / 560);
  return {
    scale: 1.04 - 0.13 * Math.pow(n, 1.4),
    rotateY: -Math.sign(dx) * 16 * Math.pow(n, 1.2),
    dim: 0.38 * Math.pow(n, 1.6),
    y: 18 * Math.pow(n, 2),
  };
}

const DEFAULT_MODEL = makeCarousel();

export function cardForIndex(i: number, cards: CardContent[], featured: CardContent, featuredIndex = DEFAULT_MODEL.featuredIndex): CardContent {
  if (i === featuredIndex) return featured;
  const len = Math.max(1, cards.length);
  return cards[(((i % len) + len) % len)] ?? featured;
}

/**
 * Horizontal promotional strip. Position comes from the physics model
 * (animations/carousel.ts); blur comes from its instantaneous velocity.
 */
export const PromotionalCarousel: React.FC<{
  x: number;
  velocity: number;
  cards: CardContent[];
  featured: CardContent;
  colors: BrandColors;
  /** 0–1: darken non-featured cards. */
  dimOthers?: number;
  /** px each side pushes outward during the reveal. */
  spread?: number;
  hideFeatured?: boolean;
  othersOpacity?: number;
  model?: CarouselModel;
}> = ({ x, velocity, cards, featured, colors, dimOthers = 0, spread = 0, hideFeatured = false, othersOpacity = 1, model = DEFAULT_MODEL }) => {
  const PITCH = model.pitch;
  const FEATURED_INDEX = model.featuredIndex;
  const cs = model.cardScale;
  const cx = VIDEO.width / 2;
  const first = Math.floor((x - cx - CAROUSEL.cardWidth) / PITCH);
  const last = Math.ceil((x + cx + CAROUSEL.cardWidth) / PITCH);
  const items: React.ReactNode[] = [];
  for (let i = first; i <= last; i++) {
    const dx = i * PITCH - x;
    if (Math.abs(dx) > cx + CAROUSEL.cardWidth) continue;
    const isFeatured = i === FEATURED_INDEX;
    if (isFeatured && hideFeatured) continue;
    const d = cardDepth(dx);
    const push = Math.sign(dx) * spread * (0.6 + 0.4 * Math.min(1, Math.abs(dx) / PITCH));
    items.push(
      <div
        key={i}
        style={{
          position: 'absolute',
          left: cx + dx + push - CAROUSEL.cardWidth / 2,
          top: CAROUSEL.centerY - CAROUSEL.cardHeight / 2 + d.y,
          transform: `perspective(1600px) rotateY(${d.rotateY}deg) scale(${cs === 1 ? d.scale : d.scale * cs})`,
          opacity: isFeatured ? 1 : othersOpacity,
          zIndex: 100 - Math.round(Math.abs(dx) / 10),
        }}
      >
        <PromotionalCard
          content={cardForIndex(i, cards, featured, FEATURED_INDEX)}
          colors={colors}
          width={CAROUSEL.cardWidth}
          height={CAROUSEL.cardHeight}
          dim={Math.min(0.82, d.dim + (isFeatured ? 0 : dimOthers))}
        />
      </div>,
    );
  }
  return (
    <MotionBlur vx={velocity} shutter={0.42} max={30} style={{ position: 'absolute', inset: 0 }}>
      {items}
    </MotionBlur>
  );
};
