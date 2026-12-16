import React from 'react';

/**
 * Stationary selection indicator: thin vertical line with a down-facing
 * triangle above and an up-facing triangle below.
 */
export const CenterIndicator: React.FC<{
  x: number;
  centerY: number;
  span: number;
  color?: string;
  /** 0–1 visibility. Triangles travel outward as it hides. */
  visible: number;
  /** Small pulse when a card locks in (0–1). */
  pulse?: number;
}> = ({ x, centerY, span, color = '#FFFFFF', visible, pulse = 0 }) => {
  if (visible <= 0) return null;
  const tri = 30;
  const travel = (1 - visible) * 40;
  const lineScale = visible;
  const triScale = 1 + pulse * 0.25;
  const top = centerY - span / 2;
  const bottom = centerY + span / 2;
  const triangle = (dir: 'down' | 'up', y: number) => (
    <svg
      width={tri}
      height={tri * 0.8}
      viewBox="0 0 30 24"
      style={{ position: 'absolute', left: x - tri / 2, top: y, transform: `scale(${triScale})`, filter: 'drop-shadow(0 4px 8px rgba(0,0,0,0.35))' }}
    >
      <path d={dir === 'down' ? 'M3 2 L27 2 L15 22 Z' : 'M3 22 L27 22 L15 2 Z'} fill={color} stroke={color} strokeWidth="2" strokeLinejoin="round" />
    </svg>
  );
  return (
    <div style={{ position: 'absolute', inset: 0, opacity: Math.min(1, visible * 1.4), pointerEvents: 'none' }}>
      <div
        style={{
          position: 'absolute',
          left: x - 1.5,
          top,
          width: 3,
          height: span,
          background: `linear-gradient(180deg, ${color}00 0%, ${color} 12%, ${color} 88%, ${color}00 100%)`,
          transform: `scaleY(${lineScale})`,
          boxShadow: '0 0 12px rgba(255,255,255,0.25)',
          borderRadius: 2,
        }}
      />
      {triangle('down', top - tri * 0.8 - 6 - travel)}
      {triangle('up', bottom + 6 + travel)}
    </div>
  );
};
