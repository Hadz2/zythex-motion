import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import type { BrandSettings } from '../config/brand';
import { EASE } from '../animations/easings';
import { progress, springAt, SPRINGS } from '../animations/motion';
import { Logo } from './Logo';

/**
 * Animated logo: hex cell draws on, Z bond follows, wordmark letters rise
 * through a mask, then the whole lock-up settles with a subtle scale.
 */
export const LogoReveal: React.FC<{
  brand: BrandSettings;
  color: string;
  start: number;
  size: number;
  onDark?: boolean;
  layout?: 'horizontal' | 'stacked';
  /** Slow scale drift applied after the reveal (e.g. 0.03 = +3%). */
  drift?: number;
  driftFrames?: number;
  style?: React.CSSProperties;
}> = ({ brand, color, start, size, onDark = true, layout = 'horizontal', drift = 0.025, driftFrames = 120, style }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const draw = progress(frame, start, start + 26, EASE.inOutSoft);
  const word = progress(frame, start + 8, start + 34, EASE.out);
  const s = springAt(frame, start, fps, SPRINGS.settle);
  const scale = 0.9 + 0.1 * s + drift * progress(frame, start + 20, start + 20 + driftFrames, EASE.outSoft);
  const opacity = progress(frame, start, start + 10, EASE.linear);
  return (
    <div style={{ transform: `scale(${scale})`, opacity, ...style }}>
      <Logo brand={brand} color={color} size={size} onDark={onDark} layout={layout} draw={draw} wordReveal={word} />
    </div>
  );
};
