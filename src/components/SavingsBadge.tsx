import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { progress, springAt, SPRINGS } from '../animations/motion';
import { EASE } from '../animations/easings';
import { Checkmark } from './Checkmark';

/** Savings badge: bouncy spring entrance, then the checkmark draws on. */
export const SavingsBadge: React.FC<{ start: number; text: string; bg: string; fg: string; checkBg: string; checkFg: string; fontSize?: number }> = ({
  start,
  text,
  bg,
  fg,
  checkBg,
  checkFg,
  fontSize = 34,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = springAt(frame, start, fps, SPRINGS.bouncy);
  const draw = progress(frame, start + 6, start + 24, EASE.inOutSoft);
  const shine = progress(frame, start + 10, start + 40, EASE.inOutSoft);
  if (frame < start) return null;
  return (
    <div
      style={{
        position: 'relative',
        display: 'inline-flex',
        alignItems: 'center',
        gap: 14,
        padding: '16px 28px 16px 18px',
        borderRadius: 999,
        background: bg,
        color: fg,
        fontWeight: 800,
        fontSize,
        transform: `scale(${0.4 + 0.6 * s}) rotate(${(1 - s) * -6}deg)`,
        transformOrigin: 'right center',
        opacity: Math.min(1, s * 3),
        boxShadow: '0 14px 30px rgba(0, 93, 99, 0.35), inset 0 1px 0 rgba(255,255,255,0.3)',
        overflow: 'hidden',
        whiteSpace: 'nowrap',
      }}
    >
      <Checkmark size={fontSize * 1.25} draw={draw} color={checkFg} fill={checkBg} />
      {text}
      <div
        style={{
          position: 'absolute',
          top: 0,
          bottom: 0,
          width: 80,
          left: `${-20 + shine * 140}%`,
          background: 'linear-gradient(90deg, rgba(255,255,255,0), rgba(255,255,255,0.35), rgba(255,255,255,0))',
          transform: 'skewX(-20deg)',
          opacity: shine > 0 && shine < 1 ? 1 : 0,
        }}
      />
    </div>
  );
};
