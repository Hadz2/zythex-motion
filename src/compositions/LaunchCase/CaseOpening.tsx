import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { EASE } from '../../animations/easings';
import { progress, springAt } from '../../animations/motion';
import { useQuality } from '../../engine/quality';
import { useTuning } from '../../engine/tuning';
import type { LaunchCaseProps } from './config';
import { LAUNCH_BEATS as B, LAUNCH_TIMING as T } from './config';
import { CaseModel } from './CaseModel';
import { TRAY_CENTER } from './caseGeometry';

/** Case anchor: the canvas point that is placed at the camera target. */
const ANCHOR = { x: 630, y: 745 };

/** Camera / case placement over time (also used by the reward cards to find the tray). */
export function casePlacement(frame: number) {
  // anticipation (blurred, behind the copy) → forward → push in on the latches → pull back with the cards → exit
  const fwd = progress(frame, B.caseForward, B.caseForward + 34, EASE.inOut);
  const push = progress(frame, 322, 382, EASE.inOutSoft);
  const pull = progress(frame, 392, T.caseOpen.end, EASE.inOutSoft);
  const exit = progress(frame, T.rewards.start, T.rewards.start + 30, EASE.in);
  const drift = progress(frame, T.anticipation.start, B.caseForward, EASE.linear);
  const s = 0.5 + 0.06 * drift + 0.3 * fwd + 0.12 * push - 0.25 * pull;
  const cy = 1330 - 40 * drift - 190 * fwd - 30 * push + 330 * pull + 380 * exit;
  const blur = (1 - fwd) * 7;
  const opacity = progress(frame, T.anticipation.start - 4, T.anticipation.start + 24, EASE.linear) * (0.55 + 0.45 * fwd) * (1 - exit);
  const dim = 0.55 + 0.45 * fwd;
  return { s, cx: 540, cy, blur, opacity, dim };
}

export function trayScreen(frame: number) {
  const c = casePlacement(frame);
  return { x: c.cx + (TRAY_CENTER.x - ANCHOR.x) * c.s, y: c.cy + (TRAY_CENTER.y - ANCHOR.y) * c.s, s: c.s };
}

/** 5.0–7.8 s · latches release, the lid swings open on its hinge, light floods out. */
export const CaseOpening: React.FC<{ p: LaunchCaseProps }> = ({ p }) => {
  const frame = useCurrentFrame();
  const quality = useQuality();
  const t = useTuning();
  if (frame < T.anticipation.start - 4 || frame > T.rewards.start + 34) return null;
  const c = casePlacement(frame);
  // Case-opening speed: time inside the opening beat runs faster/slower.
  const f = frame < B.latchL - 6 ? frame : B.latchL - 6 + (frame - (B.latchL - 6)) * t.caseSpeed;
  const latch = { damping: 9, stiffness: 260, mass: 0.5 };
  const latchL = springAt(f, B.latchL, 60, latch);
  const latchR = springAt(f, B.latchR, 60, latch);
  const glint = (at: number) => Math.exp(-Math.pow((f - at - 2) / 5, 2));
  const prePop = 5 * progress(f, B.latchR + 2, B.lidStart, EASE.out);
  const swing = springAt(f, B.lidStart, 60, { damping: 12, stiffness: 95, mass: 1 });
  const angle = prePop + (105 - 5) * swing;
  const light = progress(f, B.lidStart + 2, B.lidStart + 30, EASE.out) * (1 + 0.06 * Math.sin(frame / 3.1)) * t.glow;
  const thud = f >= 384 && f < 400 ? Math.sin((f - 384) * 2) * 4 * Math.exp(-(f - 384) / 4) : 0;
  const cc = p.caseColors;
  return (
    <AbsoluteFill style={{ opacity: c.opacity }}>
      <div
        style={{
          position: 'absolute',
          left: c.cx - ANCHOR.x * c.s,
          top: c.cy - ANCHOR.y * c.s + thud,
          transform: `scale(${c.s})`,
          transformOrigin: '0 0',
          filter: [quality !== 'performance' && c.blur > 0.3 ? `blur(${c.blur}px)` : '', c.dim < 0.99 ? `brightness(${c.dim})` : ''].join(' ').trim() || undefined,
        }}
      >
        <CaseModel images={p.caseScene} angle={angle} latchL={latchL} latchR={latchR} glintL={glint(B.latchL)} glintR={glint(B.latchR)} light={Math.min(1.2, light)} shell={cc.shell} glow={cc.glow} gold={cc.gold} shadow={t.shadow} />
      </div>
    </AbsoluteFill>
  );
};
