import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { EASE } from '../../animations/easings';
import { progress, springAt, SPRINGS } from '../../animations/motion';
import { LightRing, RadialBurst } from '../../components/RadialBurst';
import { MotionBlur } from '../../components/MotionBlurTransition';
import { useTextStyle, Offset, styled } from '../../engine/textStyle';
import { displayStack } from '../../utils/fonts';
import { stripMarkup } from '../../utils/richText';
import type { LaunchCaseProps } from './config';
import { LAUNCH_BEATS as B, LAUNCH_TIMING as T } from './config';
import { runStyle, useFit, type Palette } from './shared';

/** 1.8–3.6 s · "BUY ONE / GET ONE / FREE." — gold metallic, FREE largest, light sweep, ring, bass hit. */
export const BogoReveal: React.FC<{ p: LaunchCaseProps; pal: Palette }> = ({ p, pal }) => {
  const frame = useCurrentFrame();
  const ts = useTextStyle('bogo');
  const lines = p.bogo.lines;
  const last = lines.length - 1;
  const sizes = lines.map((l, i) => useFit(l, i === last ? 340 : 150, i === last ? 800 : 700, -0.025));
  if (frame < T.bogo.start - 4 || frame > T.bogo.end + 10) return null;
  const starts = lines.map((_, i) => (i === last ? B.freeHit - 6 : T.bogo.start + i * 9));
  const out = progress(frame, T.bogo.end - 12, T.bogo.end + 6, EASE.inStrong);
  const sheen = progress(frame, B.freeHit + 10, B.freeHit + 62, EASE.inOutSoft);
  const burst = progress(frame, B.freeHit, B.freeHit + 10, EASE.out) * (1 - progress(frame, T.bogo.end - 20, T.bogo.end, EASE.linear));
  const shake = frame >= B.freeHit && frame < B.freeHit + 16 ? Math.sin((frame - B.freeHit) * 2.3) * 9 * Math.exp(-(frame - B.freeHit) / 4) : 0;
  const totalH = sizes.reduce((a, s, i) => a + s * (i === last ? 0.96 : 1.0), 0) + 20;
  let y = 930 - totalH / 2;
  return (
    <AbsoluteFill style={{ opacity: 1 - out, transform: `scale(${1 + 0.5 * out}) translateY(${shake}px)`, transformOrigin: '540px 960px' }}>
      <RadialBurst frame={frame} intensity={0.55 * burst} center={{ x: 540, y: 1070 }} rayColor={pal.gold} glowColor={pal.gold} rays={44} speed={0.08} />
      <LightRing frame={frame} start={B.freeHit + 1} center={{ x: 540, y: 1090 }} color={pal.gold} maxRadius={900} width={4} />
      <LightRing frame={frame} start={B.freeHit + 7} duration={50} center={{ x: 540, y: 1090 }} color={pal.aqua} maxRadius={650} width={2} />
      <Offset ts={ts}>
        {lines.map((l, i) => {
          const big = i === last;
          const s = springAt(frame, starts[i], 60, big ? { damping: 11, stiffness: 210, mass: 0.8 } : SPRINGS.pop);
          const top = y;
          y += sizes[i] * (big ? 0.96 : 1.0) + (i === last - 1 ? 20 : 0);
          const vScale = (big ? 2.2 : 1.5) - (big ? 1.2 : 0.5) * s;
          const blurV = Math.abs(springAt(frame + 1, starts[i], 60, big ? { damping: 11, stiffness: 210, mass: 0.8 } : SPRINGS.pop) - s) * 900;
          const st = styled({ fontFamily: displayStack, fontWeight: 800, fontSize: sizes[i], letterSpacing: -0.025 * sizes[i], lineHeight: 1, whiteSpace: 'nowrap' }, ts);
          return (
            <div key={i} style={{ position: 'absolute', left: 0, right: 0, top, display: 'flex', justifyContent: 'center', opacity: Math.min(1, s * 3), transform: `scale(${vScale})`, transformOrigin: `540px ${sizes[i] / 2}px` }}>
              <MotionBlur vy={blurV} shutter={0.35} max={24}>
                <div style={{ ...st, ...runStyle('gold', pal, Math.max(0, sheen - i * 0.08)) }}>{stripMarkup(l)}</div>
              </MotionBlur>
            </div>
          );
        })}
      </Offset>
    </AbsoluteFill>
  );
};
