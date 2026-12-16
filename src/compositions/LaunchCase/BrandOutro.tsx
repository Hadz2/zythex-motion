import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { EASE } from '../../animations/easings';
import { progress, springAt, SPRINGS } from '../../animations/motion';
import { Logo } from '../../components/Logo';
import { useTextStyle, Offset, styled } from '../../engine/textStyle';
import { displayStack } from '../../utils/fonts';
import { alpha } from '../../utils/color';
import type { LaunchCaseProps } from './config';
import { LAUNCH_TIMING as T } from './config';
import { RiseLine, useFit, type Palette } from './shared';

/** 12.5–15 s · official logo, THE LAUNCH CASE, EVERY CASE INCLUDES BOGO., closing line + terms area. */
export const BrandOutro: React.FC<{ p: LaunchCaseProps; pal: Palette }> = ({ p, pal }) => {
  const frame = useCurrentFrame();
  const tsT = useTextStyle('outro.title');
  const tsG = useTextStyle('outro.tagline');
  const tsC = useTextStyle('outro.closing');
  const tsX = useTextStyle('outro.terms');
  const o = p.outro;
  const titleSize = useFit(o.title, 46, 760, 0.3);
  const tagSize = useFit(o.tagline, 84, 780, -0.01);
  const s0 = T.outro.start;
  if (frame < s0 - 4) return null;
  const logoS = springAt(frame, s0 + 2, 60, SPRINGS.settle);
  const logoDraw = progress(frame, s0 + 2, s0 + 30, EASE.inOutSoft);
  const drift = 1 + 0.03 * progress(frame, s0 + 20, T.duration, EASE.outSoft);
  const rule = progress(frame, s0 + 40, s0 + 60, EASE.out);
  const closingIn = progress(frame, s0 + 50, s0 + 66, EASE.linear);
  const termsIn = progress(frame, s0 + 60, s0 + 78, EASE.linear);
  return (
    <AbsoluteFill>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 640, display: 'flex', justifyContent: 'center', transform: `scale(${(0.92 + 0.08 * logoS) * drift})`, opacity: Math.min(1, logoS * 2) }}>
        <Logo brand={p.brand} color="#FFFFFF" size={166} onDark layout="horizontal" draw={logoDraw} wordReveal={logoDraw} />
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 860, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <Offset ts={tsT}>
          <RiseLine text={o.title} size={titleSize} pal={{ ...pal, plain: pal.aqua }} ts={tsT} start={s0 + 18} stagger={2} duration={16} letterSpacingEm={0.3} />
        </Offset>
        <Offset ts={tsG}>
          <div style={{ marginTop: 26 }}>
            <RiseLine text={o.tagline} size={tagSize} pal={pal} ts={tsG} start={s0 + 26} stagger={4} duration={20} letterSpacingEm={-0.01} />
          </div>
        </Offset>
        <div style={{ width: 120, height: 4, borderRadius: 2, margin: '34px 0 30px', background: pal.aqua, transform: `scaleX(${rule})`, boxShadow: `0 0 16px ${pal.glow}` }} />
        <Offset ts={tsC}>
          <div style={{ opacity: closingIn, transform: `translateY(${(1 - closingIn) * 14}px)`, ...styled({ fontFamily: displayStack, fontWeight: 700, fontSize: 42, color: '#DDF7F3', letterSpacing: 1, textAlign: 'center', maxWidth: 780 }, tsC) }}>{o.closing}</div>
        </Offset>
      </div>
      {o.terms.trim() && (
        <Offset ts={tsX}>
          <div style={{ position: 'absolute', left: 150, right: 150, top: 1400, textAlign: 'center', opacity: termsIn, ...styled({ fontFamily: displayStack, fontWeight: 500, fontSize: 24, lineHeight: 1.35, color: alpha('#FFFFFF', 0.6) }, tsX) }}>{o.terms}</div>
        </Offset>
      )}
    </AbsoluteFill>
  );
};
