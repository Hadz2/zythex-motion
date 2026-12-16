import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { EASE, type EaseFn } from '../animations/easings';
import { progress, springAt, SPRINGS } from '../animations/motion';
import { getTuning } from '../engine/tuning';

/**
 * Line of text that rises through a clipping mask — the classic premium
 * editorial reveal. Optional per-word or per-character stagger.
 */
export const MaskedLine: React.FC<{
  start: number;
  duration?: number;
  split?: 'none' | 'words' | 'chars';
  stagger?: number;
  ease?: EaseFn;
  /** Exit: frame at which the line drops back out through the mask. */
  exitAt?: number;
  exitDuration?: number;
  children: string;
  style?: React.CSSProperties;
  innerStyle?: React.CSSProperties;
}> = ({ start, duration = 22, split = 'none', stagger = 2, ease = EASE.out, exitAt, exitDuration = 14, children, style, innerStyle }) => {
  const frame = useCurrentFrame();
  const ts = getTuning().textSpeed;
  if (ts !== 1) {
    duration /= ts;
    stagger /= ts;
  }
  const parts = split === 'none' ? [children] : split === 'words' ? children.split(/(\s+)/) : children.split('');
  let visibleIndex = 0;
  return (
    <div style={{ overflow: 'hidden', display: 'flex', justifyContent: 'center', paddingBottom: '0.06em', marginBottom: '-0.06em', ...style }}>
      {parts.map((part, i) => {
        if (/^\s+$/.test(part)) return <span key={i} style={{ whiteSpace: 'pre' }}>{part}</span>;
        const s = start + visibleIndex++ * stagger;
        const pIn = progress(frame, s, s + duration, ease);
        const pOut = exitAt !== undefined ? progress(frame, exitAt, exitAt + exitDuration, EASE.in) : 0;
        const y = (1 - pIn) * 110 - pOut * 110;
        const rot = (1 - pIn) * 4;
        return (
          <span key={i} style={{ display: 'inline-block', transform: `translateY(${y}%) rotate(${rot}deg)`, transformOrigin: '0% 100%', whiteSpace: 'pre', ...innerStyle }}>
            {part}
          </span>
        );
      })}
    </div>
  );
};

/**
 * Two-line kinetic headline: line one rises from below, line two scales
 * forward with a controlled overshoot. Each line animates independently.
 */
export const KineticTypography: React.FC<{
  start: number;
  line1: React.ReactNode;
  line2: React.ReactNode;
  line1Style?: React.CSSProperties;
  line2Style?: React.CSSProperties;
  gap?: number;
  line2Delay?: number;
}> = ({ start, line1, line2, line1Style, line2Style, gap = 0, line2Delay = 9 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p1 = progress(frame, start, start + 20, EASE.out);
  const s2 = springAt(frame, start + line2Delay, fps, SPRINGS.pop);
  const o2 = progress(frame, start + line2Delay, start + line2Delay + 6, EASE.linear);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap }}>
      <div style={{ overflow: 'hidden', paddingBottom: '0.08em', marginBottom: '-0.08em' }}>
        <div style={{ transform: `translateY(${(1 - p1) * 115}%)`, ...line1Style }}>{line1}</div>
      </div>
      <div style={{ transform: `scale(${0.35 + 0.65 * s2})`, opacity: o2, ...line2Style }}>{line2}</div>
    </div>
  );
};
