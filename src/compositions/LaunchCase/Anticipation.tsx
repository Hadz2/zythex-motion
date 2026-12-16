import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { EASE } from '../../animations/easings';
import { progress } from '../../animations/motion';
import { useTextStyle, Offset } from '../../engine/textStyle';
import type { LaunchCaseProps } from './config';
import { LAUNCH_TIMING as T } from './config';
import { RiseLine, useFit, type Palette } from './shared';

/** 3.6–5.0 s · "AND THAT'S / JUST THE / BEGINNING." — the case waits, out of focus, behind the copy. */
export const Anticipation: React.FC<{ p: LaunchCaseProps; pal: Palette }> = ({ p, pal }) => {
  const frame = useCurrentFrame();
  const ts = useTextStyle('anticipation');
  const lines = p.anticipation.lines;
  const last = lines.length - 1;
  const sizes = lines.map((l, i) => useFit(l, i === last ? 190 : 120, MAXW(i === last)));
  if (frame < T.anticipation.start - 2 || frame > T.anticipation.end + 8) return null;
  const out = progress(frame, T.anticipation.end - 12, T.anticipation.end + 4, EASE.in);
  const build = progress(frame, T.anticipation.start + 20, T.anticipation.end, EASE.inOutSoft);
  const totalH = sizes.reduce((a, s) => a + s * 1.02, 0);
  return (
    <AbsoluteFill style={{ opacity: 1 - out, transform: `translateY(${-140 * out}px)` }}>
      <Offset ts={ts}>
        <div style={{ position: 'absolute', left: 0, right: 0, top: 760 - totalH / 2, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          {lines.map((l, i) => (
            <RiseLine key={i} text={l} size={sizes[i]} pal={pal} ts={ts} start={T.anticipation.start + i * 9} stagger={4} duration={20} lineHeight={1.02}
              glowAmt={i === last ? 0.8 + 1.4 * build : 1} letterSpacingEm={i === last ? -0.02 + 0.03 * build : -0.02} />
          ))}
        </div>
      </Offset>
    </AbsoluteFill>
  );
};
const MAXW = (wide: boolean) => (wide ? 800 : 700);
