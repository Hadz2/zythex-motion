import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { EASE } from '../../animations/easings';
import { progress } from '../../animations/motion';
import { useTextStyle, Offset } from '../../engine/textStyle';
import type { LaunchCaseProps } from './config';
import { LAUNCH_TIMING as T } from './config';
import { RiseLine, useFit, type Palette } from './shared';

/** 7.8–10.0 s · header over the 3×3 reward grid (cards are drawn by RewardCards). */
export const RewardShowcase: React.FC<{ p: LaunchCaseProps; pal: Palette }> = ({ p, pal }) => {
  const frame = useCurrentFrame();
  const ts = useTextStyle('rewards.header');
  const size = useFit(p.rewards.header, 66, 780, 0.02);
  if (frame < T.rewards.start || frame > T.rewards.end + 6) return null;
  const out = progress(frame, T.rewards.end - 14, T.rewards.end, EASE.in);
  const line = progress(frame, T.rewards.start + 16, T.rewards.start + 40, EASE.out);
  return (
    <AbsoluteFill style={{ opacity: 1 - out, transform: `translateY(${-40 * out}px)` }}>
      <Offset ts={ts}>
        <div style={{ position: 'absolute', left: 0, right: 0, top: 560 }}>
          <RiseLine text={p.rewards.header} size={size} pal={pal} ts={ts} start={T.rewards.start + 4} stagger={3} duration={18} letterSpacingEm={0.02} />
          <div style={{ margin: '22px auto 0', width: 120, height: 4, borderRadius: 2, background: pal.aqua, transform: `scaleX(${line})`, boxShadow: `0 0 16px ${pal.glow}` }} />
        </div>
      </Offset>
    </AbsoluteFill>
  );
};
