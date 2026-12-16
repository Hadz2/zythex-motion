import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { fontStack } from '../config/brand';
import { EASE } from '../animations/easings';
import { progress, springAt } from '../animations/motion';
import { MotionBlur } from './MotionBlurTransition';

export type BannerItem = { text: string; start: number; end: number };

/**
 * Rotating information banner. Each message enters with a quick horizontal
 * slide (motion-blurred), settles on a subtle spring, holds, then exits left.
 */
export const InformationBanner: React.FC<{
  items: BannerItem[];
  background: string;
  textColor: string;
  accent: string;
  width: number;
}> = ({ items, background, textColor, accent, width }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <div style={{ position: 'relative', width, height: 104 }}>
      {items.map((it, i) => {
        if (frame < it.start || frame > it.end + 16) return null;
        const xIn = (f: number) => 300 * (1 - springAt(f, it.start, fps, { damping: 17, stiffness: 300, mass: 0.7 }));
        const xOut = (f: number) => -300 * progress(f, it.end, it.end + 12, EASE.in);
        const x = (f: number) => xIn(f) + xOut(f);
        const v = (x(frame + 0.5) - x(frame - 0.5));
        const o = progress(frame, it.start, it.start + 8, EASE.linear) * (1 - progress(frame, it.end + 4, it.end + 14, EASE.linear));
        return (
          <MotionBlur key={i} vx={v} shutter={0.5} style={{ position: 'absolute', inset: 0 }}>
            <div
              style={{
                transform: `translateX(${x(frame)}px)`,
                opacity: o,
                height: 104,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 18,
                borderRadius: 52,
                background,
                boxShadow: '0 18px 40px rgba(0,10,12,0.4), 0 3px 8px rgba(0,10,12,0.25), inset 0 -3px 0 rgba(0,60,64,0.12), inset 0 1px 0 rgba(255,255,255,0.9)',
                fontFamily: fontStack,
                color: textColor,
                fontWeight: 700,
                fontSize: 36,
                letterSpacing: 0.2,
                padding: '0 40px',
              }}
            >
              <span style={{ width: 12, height: 12, borderRadius: 3, background: accent, transform: 'rotate(45deg)', flexShrink: 0 }} />
              <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{it.text}</span>
            </div>
          </MotionBlur>
        );
      })}
    </div>
  );
};
