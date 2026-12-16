import React from 'react';
import { LogoMark } from './Logo';

/** Original shopping-bag icon; handle swing and body tilt are driven by props. */
export const ShoppingBagIcon: React.FC<{ size: number; body: string; bodyDark: string; handle: string; mark: string; handleSwing?: number }> = ({
  size,
  body,
  bodyDark,
  handle,
  mark,
  handleSwing = 0,
}) => (
  <div style={{ position: 'relative', width: size, height: size * 1.12 }}>
    <svg width={size} height={size * 1.12} viewBox="0 0 100 112" style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
      <defs>
        <linearGradient id="bagBody" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={body} />
          <stop offset="1" stopColor={bodyDark} />
        </linearGradient>
      </defs>
      <g style={{ transform: `rotate(${handleSwing}deg)`, transformOrigin: '50px 34px' }}>
        <path d="M32 36 C32 12 68 12 68 36" fill="none" stroke={handle} strokeWidth="7" strokeLinecap="round" />
      </g>
      <path d="M14 34 Q14 30 18 30 L82 30 Q86 30 86.4 34 L92 100 Q92.4 106 86 106 L14 106 Q7.6 106 8 100 Z" fill="url(#bagBody)" />
      <path d="M14 34 Q14 30 18 30 L82 30 Q86 30 86.4 34 L87 42 L13.3 42 Z" fill="#fff" opacity="0.14" />
      <circle cx="32" cy="42" r="3.6" fill={handle} />
      <circle cx="68" cy="42" r="3.6" fill={handle} />
    </svg>
    <div style={{ position: 'absolute', left: '50%', top: '64%', transform: 'translate(-50%, -50%)' }}>
      <LogoMark size={size * 0.3} color={mark} strokeWidth={8} />
    </div>
  </div>
);
