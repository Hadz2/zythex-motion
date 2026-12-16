import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { EASE } from '../../animations/easings';
import { progress, velocityOf } from '../../animations/motion';
import { MotionBlur } from '../../components/MotionBlurTransition';
import { useTextStyle, Offset } from '../../engine/textStyle';
import type { LaunchCaseProps } from './config';
import { LAUNCH_TIMING as T } from './config';
import { RiseLine, useFit, type Palette } from './shared';

/** 0–1.8 s · "THE WORST / YOU CAN WIN?" — copy already moving on frame 0 (no empty opening). */
export const HookScene: React.FC<{ p: LaunchCaseProps; pal: Palette }> = ({ p, pal }) => {
  const frame = useCurrentFrame();
  const ts = useTextStyle('hook');
  const lines = p.hook.lines;
  const sizes = lines.map((l, i) => useFit(l, i === 0 ? 190 : 150));
  if (frame > T.hook.end + 6) return null;
  const exitY = (f: number) => -320 * progress(f, T.hook.end - 12, T.hook.end + 4, EASE.inStrong);
  const vy = velocityOf(exitY, frame);
  const pulse = Math.exp(-Math.pow((frame - 34) / 9, 2)); // emphasis on the aqua word
  const drift = 1 + 0.05 * progress(frame, 0, T.hook.end, EASE.linear);
  const fade = 1 - progress(frame, T.hook.end - 4, T.hook.end + 4, EASE.linear);
  const totalH = sizes.reduce((a, s) => a + s * 1.04, 0);
  return (
    <AbsoluteFill style={{ opacity: fade }}>
      <MotionBlur vy={vy} shutter={0.45} style={{ position: 'absolute', inset: 0 }}>
        <Offset ts={ts}>
          <div style={{ position: 'absolute', left: 0, right: 0, top: 930 - totalH / 2, transform: `translateY(${exitY(frame)}px) scale(${drift})`, transformOrigin: '540px 0px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
            {lines.map((l, i) => (
              <RiseLine key={i} text={l} size={sizes[i]} pal={pal} ts={ts} start={i === 0 ? -10 : 10} stagger={5} duration={22} glowAmt={1 + pulse * 1.4} lineHeight={1.02}
                style={{ transform: i === 0 ? `scale(${1 + 0.04 * pulse})` : undefined }} />
            ))}
          </div>
        </Offset>
      </MotionBlur>
    </AbsoluteFill>
  );
};
