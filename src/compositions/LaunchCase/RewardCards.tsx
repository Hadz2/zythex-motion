import React from 'react';
import { AbsoluteFill, Img, useCurrentFrame } from 'remotion';
import { EASE } from '../../animations/easings';
import { mix, progress, springAt } from '../../animations/motion';
import { MotionBlur } from '../../components/MotionBlurTransition';
import { useTuning } from '../../engine/tuning';
import { RARITY_COLORS, type Reward } from '../../config/rewards';
import { resolveAsset } from '../../utils/assets';
import { alpha } from '../../utils/color';
import { LAUNCH_BEATS as B, LAUNCH_TIMING as T } from './config';
import { trayScreen } from './CaseOpening';

const RATIO = 0.6; // official card art is 1200×720
const FAN_W = 220;
const GRID_W = 248;
const GRAND_W = 720;
const GRID = { cx: 540, cy: 1010, gx: 18, gy: 26 };
const GRAND = { x: 540, y: 600 };

type State = { x: number; y: number; w: number; rot: number; rx: number; ry: number; opacity: number; z: number };

function fanPos(i: number) {
  const th = ((i - 4) * 5 * Math.PI) / 180;
  const R = 1000;
  return { x: 540 + R * Math.sin(th), y: 700 + R - R * Math.cos(th) - 0 * 1, rot: (i - 4) * 5 };
}
function gridPos(i: number) {
  const col = i % 3, row = Math.floor(i / 3);
  const h = GRID_W * RATIO;
  return { x: GRID.cx + (col - 1) * (GRID_W + GRID.gx), y: GRID.cy + (row - 1) * (h + GRID.gy) };
}

export function cardState(i: number, frame: number, n: number, top: number, float: number): State | null {
  const start = B.cardsStart + i * 4;
  if (frame < start) return null;
  const tray = trayScreen(Math.min(frame, T.caseOpen.end));
  const rise = springAt(frame, start, 60, { damping: 15, stiffness: 120, mass: 0.8 });
  const fan = fanPos(i * (8 / Math.max(1, n - 1)));
  let x = mix(tray.x, fan.x, rise);
  let y = mix(tray.y, fan.y, rise) - 110 * Math.sin(Math.min(1, rise) * Math.PI);
  let w = mix(40, FAN_W, rise);
  let rot = mix(0, fan.rot, rise);
  let rx = 0, ry = 0;
  let opacity = Math.min(1, rise * 3);
  let z = i;
  // fan → 3×3 grid
  const g = springAt(frame, T.rewards.start + i * 2, 60, { damping: 16, stiffness: 130, mass: 0.9 });
  if (g > 0) {
    const gp = gridPos(i);
    x = mix(x, gp.x, g); y = mix(y, gp.y, g); w = mix(w, GRID_W, g); rot = mix(rot, 0, g);
    const fl = Math.min(1, g) * float;
    y += Math.sin((frame + i * 23) / 38) * 7 * fl;
    rx = Math.sin((frame + i * 11) / 50) * 7 * fl;
    ry = Math.cos((frame + i * 13) / 60) * 9 * fl;
  }
  // grid → grand (top reward forward, others recede)
  const ge = progress(frame, T.grand.start - 12, T.grand.start + 8, EASE.in);
  if (i === top) {
    const gr = springAt(frame, T.grand.start - 8, 60, { damping: 17, stiffness: 100, mass: 1 });
    x = mix(x, GRAND.x, gr); y = mix(y, GRAND.y + Math.sin(frame / 45) * 8 * float * gr, gr); w = mix(w, GRAND_W, gr);
    rx = mix(rx, 5, gr); ry = mix(ry, Math.sin(frame / 70) * 9 * float, gr);
    z = 100;
    const out = progress(frame, T.outro.start - 12, T.outro.start + 8, EASE.in);
    w *= 1 + 0.25 * out; opacity *= 1 - out; y -= 60 * out;
  } else if (ge > 0) {
    w *= 1 - 0.2 * ge; opacity *= 1 - ge; y += 50 * ge;
  }
  if (opacity <= 0.002) return null;
  return { x, y, w, rot, rx, ry, opacity, z };
}

/** 6.6–12.5 s · the nine official reward cards rise from the case, form the grid, and the top reward comes forward. */
export const RewardCards: React.FC<{ rewards: Reward[]; topIndex: number; glow: string; gold: string }> = ({ rewards, topIndex, glow, gold }) => {
  const frame = useCurrentFrame();
  const t = useTuning();
  if (frame < B.cardsStart || frame > T.outro.start + 10) return null;
  const n = rewards.length;
  const top = Math.min(n - 1, Math.max(0, topIndex));
  const items = rewards
    .map((r, i) => ({ r, i, s: cardState(i, frame, n, top, t.float), prev: cardState(i, frame - 1, n, top, t.float) }))
    .filter((c) => c.s)
    .sort((a, b) => a.s!.z - b.s!.z);
  return (
    <AbsoluteFill>
      {items.map(({ r, i, s, prev }) => {
        const st = s!;
        const h = st.w * RATIO;
        const vx = prev ? st.x - prev.x : 0;
        const vy = prev ? st.y - prev.y : 0;
        const sweep = progress(frame, 520 + i * 5, 556 + i * 5, EASE.inOutSoft);
        const isTop = i === top;
        const rare = r.rarity === 'Mythic' || r.rarity === 'Legendary';
        const pulse = 0.5 + 0.5 * Math.sin(frame / 9 + i);
        const glowAmt = (isTop && frame > T.grand.start - 10 ? 1 : rare ? 0.45 * pulse : 0) * t.glow;
        const rc = RARITY_COLORS[r.rarity];
        return (
          <div key={r.id} style={{ position: 'absolute', left: st.x - st.w / 2, top: st.y - h / 2, width: st.w, height: h, opacity: st.opacity, transform: `perspective(1100px) rotate(${st.rot}deg) rotateX(${st.rx}deg) rotateY(${st.ry}deg)` }}>
            <MotionBlur vx={vx} vy={vy} shutter={0.35} max={20} style={{ width: '100%', height: '100%' }}>
              <div style={{ position: 'relative', width: '100%', height: '100%', borderRadius: st.w * 0.045, boxShadow: `0 ${st.w * 0.08}px ${st.w * 0.16}px rgba(0,0,0,${0.5 * t.shadow})${glowAmt > 0 ? `, 0 0 ${st.w * 0.12}px ${alpha(isTop ? glow : rc, 0.55 * glowAmt)}, 0 0 ${st.w * 0.3}px ${alpha(isTop ? gold : rc, 0.3 * glowAmt)}` : ''}` }}>
                <Img src={resolveAsset(r.image)} style={{ width: '100%', height: '100%', display: 'block' }} />
                {sweep > 0 && sweep < 1 && (
                  <div style={{ position: 'absolute', inset: 0, borderRadius: st.w * 0.045, overflow: 'hidden', mixBlendMode: 'screen' }}>
                    <div style={{ position: 'absolute', top: '-30%', bottom: '-30%', width: '30%', left: `${-40 + sweep * 150}%`, transform: 'rotate(18deg)', background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.55), transparent)' }} />
                  </div>
                )}
              </div>
            </MotionBlur>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
