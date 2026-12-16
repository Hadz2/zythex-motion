import React from 'react';
import { Img } from 'remotion';
import { resolveAsset } from '../../utils/assets';
import { alpha, mixHex } from '../../utils/color';
import { useQuality } from '../../engine/quality';
import {
  CASE_CANVAS, LATCHES, LID_BOX, LID_TOP_SIZE, OPEN_ANGLE, TRAY_CENTER,
  lidInnerSrc, lidPose, quadMatrix, rect, signedArea, type Pt,
} from './caseGeometry';

const INNER_SRC = lidInnerSrc();
const CLOSED_TOP_AREA = (() => {
  const p = lidPose(0);
  return signedArea([p.topBL, p.topBR, p.topFR, p.topFL]);
})();
const OPEN_INNER_AREA = (() => {
  const p = lidPose(OPEN_ANGLE);
  return signedArea([p.frontL, p.frontR, p.hingeR, p.hingeL]);
})();

const Face: React.FC<{ w: number; h: number; src: Pt[]; dst: Pt[]; style?: React.CSSProperties; children?: React.ReactNode }> = ({ w, h, src, dst, style, children }) => {
  const m = quadMatrix(src, dst);
  if (!m) return null;
  return (
    <div style={{ position: 'absolute', left: 0, top: 0, width: w, height: h, transformOrigin: '0 0', transform: m, ...style }}>
      {children}
    </div>
  );
};

export type CaseImages = {
  bodyImage: string;
  lidInnerImage: string;
  lidTopImage: string;
  latchLeftImage: string;
  latchRightImage: string;
};

/**
 * The official Launch Case as separately moving parts. Lives in a
 * CASE_CANVAS × CASE_CANVAS box (the source art's pixel space); scale it from outside.
 */
export const CaseModel: React.FC<{
  images: CaseImages;
  /** Lid opening angle in degrees (0 closed, ~105 open). */
  angle: number;
  /** Latch release progress (0 = clamped, 1 = released) incl. overshoot. */
  latchL: number;
  latchR: number;
  /** 0–1 flash on each latch at release. */
  glintL?: number;
  glintR?: number;
  /** 0–1 interior light (tray glow + beams). */
  light: number;
  shell: string;
  glow: string;
  gold: string;
  shadow?: number;
}> = ({ images, angle, latchL, latchR, glintL = 0, glintR = 0, light, shell, glow, gold, shadow = 1 }) => {
  const quality = useQuality();
  const pose = lidPose(angle);
  const topDst = [pose.topBL, pose.topBR, pose.topFR, pose.topFL];
  const innerDst = [pose.frontL, pose.frontR, pose.hingeR, pose.hingeL];
  const frontDst = [pose.topFL, pose.topFR, pose.frontR, pose.frontL];
  const leftDst = [pose.topBL, pose.topFL, pose.frontL, pose.hingeL];
  const topArea = signedArea(topDst);
  const innerArea = signedArea(innerDst);
  const frontArea = signedArea(frontDst);
  const leftArea = signedArea(leftDst);

  const topLit = Math.max(0, Math.min(1.3, topArea / CLOSED_TOP_AREA));
  const innerLit = Math.max(0, Math.min(1, innerArea / OPEN_INNER_AREA));

  const lidBehind = angle > 70;
  // Near the photographed angle the interior art already shows the rim — hand over to it.
  const wallFade = Math.max(0, Math.min(1, (96 - angle) / 22));
  const wallBg = `linear-gradient(180deg, ${mixHex(shell, '#3d8f8c', 0.32)} 0%, ${mixHex(shell, '#1a6b69', 0.25)} 18%, ${shell} 62%, ${mixHex(shell, '#000000', 0.35)} 100%)`;

  const lid = (
    <>
      {leftArea < -40 && (
        <Face w={400} h={160} src={rect(400, 160)} dst={leftDst} style={{ background: `linear-gradient(90deg, ${mixHex(shell, '#000', 0.4)}, ${mixHex(shell, '#000', 0.15)})`, borderRadius: 22 }} />
      )}
      {frontArea > 40 && wallFade > 0.01 && (
        <Face w={1000} h={200} src={rect(1000, 200)} dst={frontDst} style={{ background: wallBg, borderRadius: '10px 10px 4px 4px', overflow: 'hidden', opacity: wallFade }}>
          {/* glowing seam where lid meets body */}
          <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 9, background: glow, opacity: 0.85, boxShadow: `0 0 18px ${glow}` }} />
          <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 22, background: 'linear-gradient(180deg, rgba(255,255,255,0.16), transparent)' }} />
        </Face>
      )}
      {innerArea > 60 && (
        <Face w={LID_BOX.w} h={LID_BOX.h} src={INNER_SRC} dst={innerDst} style={{ filter: `brightness(${0.42 + 0.58 * innerLit})` }}>
          <Img src={resolveAsset(images.lidInnerImage)} style={{ width: LID_BOX.w, height: LID_BOX.h, display: 'block' }} />
          {/* interior catches the tray light as it opens */}
          <div style={{ position: 'absolute', inset: 0, background: `radial-gradient(70% 60% at 45% 95%, ${alpha(glow, 0.22 * light)}, transparent 70%)`, mixBlendMode: 'screen' }} />
        </Face>
      )}
      {topArea > 60 && (
        <Face w={LID_TOP_SIZE.w} h={LID_TOP_SIZE.h} src={rect(LID_TOP_SIZE.w, LID_TOP_SIZE.h)} dst={topDst} style={{ filter: `brightness(${0.5 + 0.28 * topLit}) saturate(1.05)` }}>
          <Img src={resolveAsset(images.lidTopImage)} style={{ width: LID_TOP_SIZE.w, height: LID_TOP_SIZE.h, display: 'block' }} />
        </Face>
      )}
    </>
  );

  const latch = (k: 'l' | 'r', p: number, glint: number, src: string) => {
    const L = LATCHES[k];
    // Clamped: lever pressed up into the lid keeper; released: drops to the photographed open position.
    const up = (1 - p) * 26;
    return (
      <div style={{ position: 'absolute', left: L.x, top: L.y, width: L.w, height: L.h, transform: `translateY(${-up}px) scaleY(${0.86 + 0.14 * p})`, transformOrigin: '50% 0%' }}>
        <Img src={resolveAsset(src)} style={{ width: L.w, height: L.h, display: 'block' }} />
        {glint > 0 && (
          <div style={{ position: 'absolute', left: -40, top: -50, width: L.w + 80, height: 140, background: `radial-gradient(closest-side, rgba(255,255,255,${0.9 * glint}), ${alpha(glow, 0.4 * glint)} 45%, transparent)`, mixBlendMode: 'screen' }} />
        )}
      </div>
    );
  };

  const beams = light > 0.01 && (
    <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', mixBlendMode: 'screen' }}>
      <div
        style={{
          position: 'absolute', left: TRAY_CENTER.x - 520, top: TRAY_CENTER.y - 900, width: 1040, height: 960,
          background: `radial-gradient(40% 70% at 50% 100%, ${alpha(glow, 0.55 * light)}, ${alpha(glow, 0.12 * light)} 55%, transparent 80%)`,
          filter: quality === 'performance' ? undefined : 'blur(6px)',
        }}
      />
      {[-24, -11, 0, 12, 25].map((deg, i) => (
        <div
          key={i}
          style={{
            position: 'absolute', left: TRAY_CENTER.x - 60, top: TRAY_CENTER.y - 1000, width: 120, height: 1000,
            transformOrigin: '50% 100%', transform: `rotate(${deg}deg) scaleX(${0.7 + (i % 2) * 0.5})`,
            background: `linear-gradient(0deg, ${alpha(i % 2 ? gold : glow, 0.5 * light)} 0%, ${alpha(i % 2 ? gold : glow, 0.12 * light)} 45%, transparent 90%)`,
            filter: quality === 'performance' ? undefined : 'blur(10px)',
          }}
        />
      ))}
      <div style={{ position: 'absolute', left: TRAY_CENTER.x - 260, top: TRAY_CENTER.y - 70, width: 520, height: 140, borderRadius: '50%', background: `radial-gradient(closest-side, ${alpha('#FFFFFF', 0.7 * light)}, ${alpha(glow, 0.45 * light)} 50%, transparent)` }} />
    </div>
  );

  return (
    <div style={{ position: 'relative', width: CASE_CANVAS, height: CASE_CANVAS }}>
      {/* floor shadow + glow pool */}
      <div style={{ position: 'absolute', left: 170, top: 990, width: 930, height: 110, borderRadius: '50%', background: `radial-gradient(closest-side, rgba(0,0,0,${0.55 * shadow}), transparent)`, filter: quality === 'performance' ? undefined : 'blur(8px)' }} />
      <div style={{ position: 'absolute', left: 120, top: 960, width: 1030, height: 170, borderRadius: '50%', background: `radial-gradient(closest-side, ${alpha(glow, 0.16 + 0.2 * light)}, transparent)` }} />
      {lidBehind && lid}
      <Img src={resolveAsset(images.bodyImage)} style={{ position: 'absolute', left: 0, top: 0, width: CASE_CANVAS, height: CASE_CANVAS }} />
      {latch('l', latchL, glintL, images.latchLeftImage)}
      {latch('r', latchR, glintR, images.latchRightImage)}
      {!lidBehind && lid}
      {beams}
    </div>
  );
};
