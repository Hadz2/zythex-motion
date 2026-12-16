import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { EASE } from '../../animations/easings';
import { progress, springAt } from '../../animations/motion';
import { LightRing, RadialBurst } from '../../components/RadialBurst';
import { useTextStyle, Offset, styled } from '../../engine/textStyle';
import { displayStack } from '../../utils/fonts';
import { alpha } from '../../utils/color';
import type { LaunchCaseProps } from './config';
import { LAUNCH_BEATS as B, LAUNCH_TIMING as T } from './config';
import { RiseLine, runStyle, useFit, type Palette } from './shared';

/** Rays + rings behind the top-reward card. */
export const GrandBackdrop: React.FC<{ pal: Palette }> = ({ pal }) => {
  const frame = useCurrentFrame();
  if (frame < T.grand.start - 10 || frame > T.grand.end + 6) return null;
  const inn = progress(frame, T.grand.start - 6, T.grand.start + 20, EASE.out) * (1 - progress(frame, T.grand.end - 14, T.grand.end, EASE.linear));
  return (
    <AbsoluteFill>
      <RadialBurst frame={frame} intensity={0.75 * inn} center={{ x: 540, y: 600 }} rayColor={pal.aqua} glowColor={pal.gold} rays={40} speed={0.05} />
      <LightRing frame={frame} start={B.grandHit} center={{ x: 540, y: 600 }} color={pal.gold} maxRadius={900} width={4} />
      <LightRing frame={frame} start={B.grandHit + 6} duration={50} center={{ x: 540, y: 600 }} color={pal.aqua} maxRadius={700} width={2} />
    </AbsoluteFill>
  );
};

/** 10.0–12.5 s · TOP REWARD · BOGO + $800 STORE CREDIT — presented as possible, never as won. */
export const GrandReward: React.FC<{ p: LaunchCaseProps; pal: Palette }> = ({ p, pal }) => {
  const frame = useCurrentFrame();
  const tsK = useTextStyle('grand.kicker');
  const tsL = useTextStyle('grand.lines');
  const tsA = useTextStyle('grand.amount');
  const tsN = useTextStyle('grand.note');
  const g = p.grand;
  const kSize = useFit(g.kicker, 44, 700, 0.3, 800);
  const topSize = useFit(`${g.lineTop} ${g.plus}`, 120, 700);
  const amtSize = useFit(g.amount, 290, 780, -0.03);
  const botSize = useFit(g.lineBottom, 88, 780, 0.02);
  if (frame < T.grand.start || frame > T.grand.end + 8) return null;
  const out = progress(frame, T.grand.end - 12, T.grand.end + 4, EASE.in);
  const amtS = springAt(frame, B.grandHit - 4, 60, { damping: 11, stiffness: 200, mass: 0.8 });
  const sheen = progress(frame, B.grandHit + 14, B.grandHit + 70, EASE.inOutSoft);
  const noteIn = progress(frame, B.grandHit + 30, B.grandHit + 46, EASE.linear);
  const amtStyle = styled({ fontFamily: displayStack, fontWeight: 800, fontSize: amtSize, letterSpacing: -0.03 * amtSize, lineHeight: 0.95, whiteSpace: 'nowrap' }, tsA);
  return (
    <AbsoluteFill style={{ opacity: 1 - out, filter: out > 0.02 ? `blur(${out * 10}px)` : undefined }}>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 880, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <Offset ts={tsK}>
          <RiseLine text={g.kicker} size={kSize} pal={{ ...pal, plain: pal.aqua }} ts={tsK} start={T.grand.start + 10} stagger={2} duration={16} letterSpacingEm={0.3} weight={800} />
        </Offset>
        <Offset ts={tsL}>
          <div style={{ marginTop: 14 }}>
            <RiseLine text={`${g.lineTop} _${g.plus}_`} size={topSize} pal={pal} ts={tsL} start={T.grand.start + 14} stagger={5} duration={18} />
          </div>
        </Offset>
        <Offset ts={tsA}>
          <div style={{ marginTop: 6, transform: `scale(${1.9 - 0.9 * amtS})`, opacity: Math.min(1, amtS * 3), transformOrigin: '50% 60%' }}>
            <div style={{ ...amtStyle, ...runStyle('gold', pal, sheen), ...(tsA.color ? { backgroundImage: 'none', color: tsA.color } : {}) }}>{g.amount}</div>
          </div>
        </Offset>
        <Offset ts={tsL}>
          <div style={{ marginTop: 8 }}>
            <RiseLine text={g.lineBottom} size={botSize} pal={pal} ts={tsL} start={B.grandHit + 8} stagger={4} duration={18} letterSpacingEm={0.02} />
          </div>
        </Offset>
      </div>
      <Offset ts={tsN}>
        <div style={{ position: 'absolute', left: 150, right: 150, top: 1452, textAlign: 'center', opacity: noteIn, ...styled({ fontFamily: displayStack, fontWeight: 600, fontSize: 30, color: alpha('#FFFFFF', 0.72), letterSpacing: 0.5 }, tsN) }}>
          {g.note}
        </div>
      </Offset>
    </AbsoluteFill>
  );
};
