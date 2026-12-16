import React from 'react';

/** Stroke-drawn checkmark in a circle. `draw` 0–1. */
export const Checkmark: React.FC<{ size: number; draw: number; color: string; fill: string; stroke?: number }> = ({ size, draw, color, fill, stroke = 3.4 }) => {
  const circleP = Math.min(1, draw * 1.6);
  const tickP = Math.max(0, Math.min(1, draw * 1.6 - 0.6));
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" style={{ display: 'block', flexShrink: 0 }}>
      <circle cx="16" cy="16" r="15" fill={fill} transform={`scale(${circleP})`} style={{ transformOrigin: '16px 16px' }} />
      <path d="M9.5 16.5 L14 21 L22.5 11.5" fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={22} strokeDashoffset={22 * (1 - tickP)} />
    </svg>
  );
};
