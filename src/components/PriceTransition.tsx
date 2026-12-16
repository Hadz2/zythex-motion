import React from 'react';
import { interpolateColors } from 'remotion';
import { EASE } from '../animations/easings';
import { progress } from '../animations/motion';
import { formatCents } from '../utils/pricing';
import { AnimatedCounter } from './AnimatedCounter';

/**
 * Original price lifts into a smaller struck-through position while the main
 * figure counts down to the new total and shifts colour.
 */
export const PriceTransition: React.FC<{
  frame: number;
  fromCents: number;
  toCents: number;
  currency: string;
  /** Strikethrough draws over this range. */
  strike: [number, number];
  /** Counting range. */
  count: [number, number];
  inkColor: string;
  newColor: string;
  mutedColor: string;
  fontSize: number;
}> = ({ frame, fromCents, toCents, currency, strike, count, inkColor, newColor, mutedColor, fontSize }) => {
  const lift = progress(frame, strike[0] - 8, strike[0] + 10, EASE.out);
  const strikeP = progress(frame, strike[0], strike[1], EASE.inOut);
  const colorP = progress(frame, count[0], count[1], EASE.inOutSoft);
  const color = interpolateColors(colorP, [0, 1], [inkColor, newColor]);
  const counterPulse = 1 + 0.06 * Math.sin(Math.PI * progress(frame, count[1] - 4, count[1] + 10, EASE.linear));
  return (
    <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
      {/* struck original */}
      <div
        style={{
          position: 'absolute',
          right: 0,
          bottom: '100%',
          marginBottom: -6,
          opacity: lift,
          transform: `translateY(${(1 - lift) * 30}px)`,
          fontSize: fontSize * 0.46,
          fontWeight: 600,
          color: mutedColor,
          fontVariantNumeric: 'tabular-nums',
          whiteSpace: 'nowrap',
        }}
      >
        <span style={{ position: 'relative' }}>
          {formatCents(fromCents, currency)}
          <span
            style={{
              position: 'absolute',
              left: -4,
              right: -4,
              top: '54%',
              height: 3,
              borderRadius: 2,
              background: mutedColor,
              transform: `scaleX(${strikeP})`,
              transformOrigin: 'left',
            }}
          />
        </span>
      </div>
      <div style={{ transform: `scale(${counterPulse})`, transformOrigin: 'right center' }}>
        <AnimatedCounter frame={frame} start={count[0]} end={count[1]} fromCents={fromCents} toCents={toCents} currency={currency} ease={EASE.out} style={{ fontSize, fontWeight: 900, color, letterSpacing: -fontSize * 0.02 }} />
      </div>
    </div>
  );
};
