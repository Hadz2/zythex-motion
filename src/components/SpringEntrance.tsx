import React from 'react';
import { useCurrentFrame, useVideoConfig, type SpringConfig } from 'remotion';
import { springAt, SPRINGS } from '../animations/motion';

/**
 * Generic spring entrance: translates/scales/fades from an offset into place.
 * Overshoot comes from the spring itself (controlled by `config`).
 */
export const SpringEntrance: React.FC<{
  start: number;
  from?: { x?: number; y?: number; scale?: number; rotate?: number };
  config?: Partial<SpringConfig>;
  fadeFrames?: number;
  children: React.ReactNode;
  style?: React.CSSProperties;
}> = ({ start, from = { y: 40 }, config = SPRINGS.settle, fadeFrames = 10, children, style }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = springAt(frame, start, fps, config);
  const x = (from.x ?? 0) * (1 - s);
  const y = (from.y ?? 0) * (1 - s);
  const sc = 1 + ((from.scale ?? 1) - 1) * (1 - s);
  const r = (from.rotate ?? 0) * (1 - s);
  const o = Math.min(1, Math.max(0, (frame - start) / fadeFrames));
  return <div style={{ transform: `translate(${x}px, ${y}px) scale(${sc}) rotate(${r}deg)`, opacity: o, ...style }}>{children}</div>;
};
