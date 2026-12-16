/**
 * Geometry of the official Launch Case artwork (public/brand/case/empty.webp,
 * 1254×1254) and a small 3D model of its lid, so the lid can rotate on its
 * hinge independently of the body.
 *
 * Every visible face is an official image (or a shell-coloured wall) mapped
 * onto the quad the lid occupies at each frame through a true perspective
 * homography (CSS matrix3d) — not a stretch of the flat photo.
 */
export type Pt = { x: number; y: number };
const P = (x: number, y: number): Pt => ({ x, y });
const add = (a: Pt, b: Pt): Pt => P(a.x + b.x, a.y + b.y);
const mul = (a: Pt, k: number): Pt => P(a.x * k, a.y * k);

export const CASE_CANVAS = 1254;
/** lid-inner.webp is cropped from the canvas at this offset (make-case-layers.py LID_BOX). */
export const LID_BOX = { x: 330, y: 100, w: 750, h: 580 };
export const LID_TOP_SIZE = { w: 1100, h: 620 };
export const LATCHES = {
  l: { x: 262, y: 808, w: 110, h: 170 },
  r: { x: 722, y: 858, w: 106, h: 178 },
};
/** Glowing tray slot centre in canvas px (light source + card origin). */
export const TRAY_CENTER = P(612, 758);

// Hinge points (left / right) in canvas px.
const HL = P(372, 572);
const HR = P(1028, 640);
// Lid front-edge offsets from the hinge: closed (lying on the body rim) and as photographed open.
const CLOSED = { l: P(-154, 213), r: P(-43, 250) };
const OPEN = { l: P(-7, -432), r: P(17, -450) };
/** Opening angle of the photographed lid. */
export const OPEN_ANGLE = 105;
/** Lid shell depth relative to its length. */
const DEPTH = 0.22;

const rad = (d: number) => (d * Math.PI) / 180;
const co = Math.cos(rad(OPEN_ANGLE));
const so = Math.sin(rad(OPEN_ANGLE));
// Projected "up" vectors (length = lid length) solved so the model reproduces the photo exactly at OPEN_ANGLE.
const UP = {
  l: mul(add(OPEN.l, mul(CLOSED.l, -co)), 1 / so),
  r: mul(add(OPEN.r, mul(CLOSED.r, -co)), 1 / so),
};

export type LidPose = {
  hingeL: Pt; hingeR: Pt; frontL: Pt; frontR: Pt;
  /** Outer (top) face corners: back-left, back-right, front-right, front-left. */
  topBL: Pt; topBR: Pt; topFR: Pt; topFL: Pt;
};

/** Lid pose at opening angle `deg` (0 = closed). */
export function lidPose(deg: number): LidPose {
  const a = rad(deg);
  const c = Math.cos(a), s = Math.sin(a);
  const off = (k: 'l' | 'r') => add(mul(CLOSED[k], c), mul(UP[k], s));
  const nrm = (k: 'l' | 'r') => mul(add(mul(CLOSED[k], -s), mul(UP[k], c)), DEPTH);
  const frontL = add(HL, off('l'));
  const frontR = add(HR, off('r'));
  const nL = nrm('l'), nR = nrm('r');
  return {
    hingeL: HL, hingeR: HR, frontL, frontR,
    topBL: add(HL, nL), topBR: add(HR, nR), topFR: add(frontR, nR), topFL: add(frontL, nL),
  };
}

/** Signed area (screen space, y down). Positive = facing the camera for the winding used below. */
export function signedArea(q: Pt[]): number {
  let s = 0;
  for (let i = 0; i < q.length; i++) {
    const a = q[i], b = q[(i + 1) % q.length];
    s += a.x * b.y - b.x * a.y;
  }
  return s / 2;
}

/** Solve the homography mapping 4 src points to 4 dst points. */
function homography(src: Pt[], dst: Pt[]): number[] | null {
  const A: number[][] = [];
  const b: number[] = [];
  for (let i = 0; i < 4; i++) {
    const { x, y } = src[i];
    const { x: u, y: v } = dst[i];
    A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); b.push(u);
    A.push([0, 0, 0, x, y, 1, -v * x, -v * y]); b.push(v);
  }
  // Gaussian elimination with partial pivoting.
  const n = 8;
  for (let col = 0; col < n; col++) {
    let piv = col;
    for (let r = col + 1; r < n; r++) if (Math.abs(A[r][col]) > Math.abs(A[piv][col])) piv = r;
    if (Math.abs(A[piv][col]) < 1e-9) return null;
    [A[col], A[piv]] = [A[piv], A[col]];
    [b[col], b[piv]] = [b[piv], b[col]];
    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const f = A[r][col] / A[col][col];
      if (f === 0) continue;
      for (let k = col; k < n; k++) A[r][k] -= f * A[col][k];
      b[r] -= f * b[col];
    }
  }
  return b.map((v, i) => v / A[i][i]);
}

/** CSS matrix3d that maps an element's local `src` quad onto the `dst` quad (transform-origin 0 0). */
export function quadMatrix(src: Pt[], dst: Pt[]): string | null {
  const h = homography(src, dst);
  if (!h) return null;
  const [a, b, c, d, e, f, g, hh] = h;
  const m = [a, d, 0, g, b, e, 0, hh, 0, 0, 1, 0, c, f, 0, 1];
  if (m.some((v) => !Number.isFinite(v))) return null;
  return `matrix3d(${m.map((v) => +v.toFixed(9)).join(',')})`;
}

export const rect = (w: number, h: number): Pt[] => [P(0, 0), P(w, 0), P(w, h), P(0, h)];

/** Interior texture corners (lid-inner.webp px) matching frontL, frontR, hingeR, hingeL at OPEN_ANGLE. */
export function lidInnerSrc(): Pt[] {
  const o = lidPose(OPEN_ANGLE);
  return [o.frontL, o.frontR, o.hingeR, o.hingeL].map((p) => P(p.x - LID_BOX.x, p.y - LID_BOX.y));
}
