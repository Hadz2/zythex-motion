import React from 'react';
import { EASE, type EaseFn } from '../animations/easings';
import { progress } from '../animations/motion';
import { formatCents } from '../utils/pricing';

/** Integer-cent value counted between two amounts on an eased curve. */
export function countCents(frame: number, start: number, end: number, fromCents: number, toCents: number, ease: EaseFn = EASE.out): number {
  const p = progress(frame, start, end, ease);
  return Math.round(fromCents + (toCents - fromCents) * p);
}

/**
 * Price counter. Uses tabular figures so digits never jitter horizontally
 * while counting. Always lands on the exact target cent value.
 */
export const AnimatedCounter: React.FC<{
  frame: number;
  start: number;
  end: number;
  fromCents: number;
  toCents: number;
  currency?: string;
  ease?: EaseFn;
  style?: React.CSSProperties;
}> = ({ frame, start, end, fromCents, toCents, currency = '$', ease, style }) => (
  <span style={{ fontVariantNumeric: 'tabular-nums', fontFeatureSettings: '"tnum" 1', ...style }}>
    {formatCents(countCents(frame, start, end, fromCents, toCents, ease), currency)}
  </span>
);
