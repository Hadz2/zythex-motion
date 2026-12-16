#!/usr/bin/env node
/**
 * Zythex Motion — original sound design generator.
 *
 * Every sound effect used in the advertisements is synthesised here from
 * scratch (oscillators, filtered noise, envelopes). Nothing is sampled, so the
 * output is 100% original and free to use commercially.
 *
 * The generator is fully deterministic (seeded PRNG): running it twice yields
 * byte-identical WAV files.
 *
 *   node scripts/generate-sounds.mjs
 *
 * Output: public/sounds/*.wav (44.1 kHz, 16-bit, stereo)
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SR = 44100;
const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'sounds');
mkdirSync(OUT, { recursive: true });

// ───────────────────────────────────────────── utilities
const TAU = Math.PI * 2;

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const buf = (seconds) => ({ L: new Float32Array(Math.ceil(seconds * SR)), R: new Float32Array(Math.ceil(seconds * SR)) });

/** RBJ biquad with per-sample coefficient updates. */
function biquad() {
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  return (x, type, freq, q) => {
    const f = Math.min(Math.max(freq, 10), SR * 0.45);
    const w0 = (TAU * f) / SR;
    const cos = Math.cos(w0);
    const alpha = Math.sin(w0) / (2 * q);
    let b0, b1, b2;
    const a0 = 1 + alpha, a1 = -2 * cos, a2 = 1 - alpha;
    if (type === 'lp') { b0 = (1 - cos) / 2; b1 = 1 - cos; b2 = (1 - cos) / 2; }
    else if (type === 'hp') { b0 = (1 + cos) / 2; b1 = -(1 + cos); b2 = (1 + cos) / 2; }
    else { b0 = alpha; b1 = 0; b2 = -alpha; } // band-pass (constant peak gain)
    const y = (b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0;
    x2 = x1; x1 = x; y2 = y1; y1 = y;
    return y;
  };
}

const env = (t, attack, decay) => (t < 0 ? 0 : t < attack ? t / attack : Math.exp(-(t - attack) / decay));
const softClip = (x, drive = 1) => Math.tanh(x * drive) / Math.tanh(drive);

function normalize(b, peak = 0.89) {
  let m = 0;
  for (let i = 0; i < b.L.length; i++) m = Math.max(m, Math.abs(b.L[i]), Math.abs(b.R[i]));
  if (m === 0) return b;
  const g = peak / m;
  for (let i = 0; i < b.L.length; i++) { b.L[i] *= g; b.R[i] *= g; }
  return b;
}

/** Short fades so no file starts or ends with a click. */
function fades(b, inMs = 1, outMs = 8) {
  const n = b.L.length, fi = Math.floor((inMs / 1000) * SR), fo = Math.floor((outMs / 1000) * SR);
  for (let i = 0; i < fi && i < n; i++) { const g = i / fi; b.L[i] *= g; b.R[i] *= g; }
  for (let i = 0; i < fo && i < n; i++) { const g = i / fo; b.L[n - 1 - i] *= g; b.R[n - 1 - i] *= g; }
  return b;
}

function writeWav(name, b) {
  const n = b.L.length;
  const data = Buffer.alloc(n * 4);
  for (let i = 0; i < n; i++) {
    data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, b.L[i])) * 32767), i * 4);
    data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, b.R[i])) * 32767), i * 4 + 2);
  }
  const h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + data.length, 4); h.write('WAVE', 8);
  h.write('fmt ', 12); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(2, 22);
  h.writeUInt32LE(SR, 24); h.writeUInt32LE(SR * 4, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(16, 34);
  h.write('data', 36); h.writeUInt32LE(data.length, 40);
  writeFileSync(join(OUT, name), Buffer.concat([h, data]));
  console.log(`  ✓ ${name.padEnd(26)} ${(n / SR).toFixed(2)}s`);
}

/** Mix a mono generator function into a stereo buffer with constant-power pan. */
function addMono(b, start, seconds, fn, pan = 0, gain = 1) {
  const s0 = Math.floor(start * SR), n = Math.floor(seconds * SR);
  const gl = Math.cos(((pan + 1) / 4) * Math.PI) * gain, gr = Math.sin(((pan + 1) / 4) * Math.PI) * gain;
  for (let i = 0; i < n; i++) {
    const idx = s0 + i;
    if (idx < 0 || idx >= b.L.length) continue;
    const v = fn(i / SR, i);
    b.L[idx] += v * gl * Math.SQRT2;
    b.R[idx] += v * gr * Math.SQRT2;
  }
}

// ───────────────────────────────────────────── one-shot effects

/** Mechanical ratchet tick: filtered noise transient + metallic ping + body. */
function tick(pitch, seed) {
  const b = buf(0.07);
  const rnd = mulberry32(seed);
  const bp = biquad(), hp = biquad();
  addMono(b, 0, 0.07, (t) => {
    const noise = (rnd() * 2 - 1) * env(t, 0.0003, 0.0022);
    const click = bp(noise, 'bp', 5200 * pitch, 1.6) * 2.2;
    const ping = Math.sin(TAU * 2350 * pitch * t) * env(t, 0.0002, 0.006) * 0.55
      + Math.sin(TAU * 3710 * pitch * t) * env(t, 0.0002, 0.0035) * 0.25;
    const body = Math.sin(TAU * 210 * pitch * t) * env(t, 0.0005, 0.011) * 0.45;
    return hp(click + ping + body, 'hp', 120, 0.7);
  });
  return fades(normalize(b, 0.8), 0.2, 6);
}

/** Final detent "lock" — heavier, lower, with a short metallic ring. */
function lock() {
  const b = buf(0.5);
  const rnd = mulberry32(77);
  const bp = biquad();
  addMono(b, 0, 0.5, (t) => {
    const noise = (rnd() * 2 - 1) * env(t, 0.0003, 0.004);
    const click = bp(noise, 'bp', 3400, 1.2) * 2;
    const ring = (Math.sin(TAU * 1760 * t) * 0.35 + Math.sin(TAU * 2793 * t) * 0.22 + Math.sin(TAU * 4410 * t) * 0.08) * env(t, 0.0005, 0.07);
    const thump = Math.sin(TAU * (90 + 140 * Math.exp(-t / 0.012)) * t) * env(t, 0.001, 0.05) * 0.9;
    return softClip(click + ring + thump, 1.4);
  });
  return fades(normalize(b, 0.85), 0.2, 30);
}

/** Cinematic whoosh: noise through a sweeping band-pass with stereo travel. */
function whoosh(seconds, fLow, fPeak, seed, rise = 0.55) {
  const b = buf(seconds);
  const rnd = mulberry32(seed);
  const f1 = biquad(), f2 = biquad(), f1r = biquad(), f2r = biquad();
  let pink = 0;
  for (let i = 0; i < b.L.length; i++) {
    const t = i / SR, p = t / seconds;
    const shape = p < rise ? Math.pow(p / rise, 2.2) : Math.pow(1 - (p - rise) / (1 - rise), 1.6);
    const freq = fLow + (fPeak - fLow) * Math.sin(Math.min(1, p / rise) * Math.PI * 0.5) * (p < rise ? 1 : 1 - 0.55 * ((p - rise) / (1 - rise)));
    pink = pink * 0.86 + (rnd() * 2 - 1) * 0.14;
    const n = pink * 3 + (rnd() * 2 - 1) * 0.35;
    const l = f2(f1(n, 'bp', freq, 0.9), 'lp', freq * 2.4, 0.7);
    const r = f2r(f1r(n, 'bp', freq * 1.04, 0.9), 'lp', freq * 2.4, 0.7);
    const pan = -0.7 + 1.4 * p;
    const gl = Math.cos(((pan + 1) / 4) * Math.PI), gr = Math.sin(((pan + 1) / 4) * Math.PI);
    b.L[i] = l * shape * gl; b.R[i] = r * shape * gr;
  }
  return fades(normalize(b, 0.8), 5, 40);
}

/** Bass impact with harmonic saturation so it translates on phone speakers. */
function impact() {
  const b = buf(1.6);
  const rnd = mulberry32(5);
  const lp = biquad(), bp = biquad();
  let phase = 0;
  addMono(b, 0, 1.6, (t) => {
    const f = 42 + 95 * Math.exp(-t / 0.07);
    phase += (TAU * f) / SR;
    const sub = Math.sin(phase) * env(t, 0.002, 0.42);
    const harm = softClip(Math.sin(phase) * 2.5, 2.5) * env(t, 0.002, 0.16) * 0.35; // audible on small speakers
    const crack = bp((rnd() * 2 - 1), 'bp', 1800, 0.8) * env(t, 0.0005, 0.018) * 1.6;
    const tail = lp((rnd() * 2 - 1), 'lp', 380, 0.7) * env(t, 0.01, 0.35) * 0.55;
    return softClip(sub + harm + crack + tail, 1.3);
  });
  return fades(normalize(b, 0.9), 0.3, 120);
}

/** Soft digital pop. */
function pop(seed = 9, base = 1) {
  const b = buf(0.14);
  let phase = 0;
  addMono(b, 0, 0.14, (t) => {
    const f = (320 + 760 * Math.exp(-t / 0.012)) * base;
    phase += (TAU * f) / SR;
    return Math.sin(phase) * env(t, 0.0015, 0.035) + Math.sin(phase * 2) * env(t, 0.001, 0.01) * 0.2;
  });
  return fades(normalize(b, 0.75), 0.3, 20);
}

/** Bell partials helper (inharmonic ratios give a glassy, premium tone). */
const bell = (t, f, decay) =>
  (Math.sin(TAU * f * t) * 0.6 + Math.sin(TAU * f * 2.0 * t) * 0.18 * Math.exp(-t / (decay * 0.5)) +
    Math.sin(TAU * f * 2.76 * t) * 0.12 * Math.exp(-t / (decay * 0.3)) + Math.sin(TAU * f * 5.4 * t) * 0.05 * Math.exp(-t / (decay * 0.15))) *
  env(t, 0.002, decay);

/** Two-note confirmation chime (E6 → B6). */
function chime() {
  const b = buf(1.4);
  addMono(b, 0, 1.3, (t) => bell(t, 1318.5, 0.35), -0.15, 0.8);
  addMono(b, 0.085, 1.3, (t) => bell(t, 1975.5, 0.45), 0.15, 0.9);
  return fades(normalize(b, 0.7), 0.5, 200);
}

/** Card selection: soft thock + upward shimmer. */
function select() {
  const b = buf(0.9);
  const rnd = mulberry32(31);
  const bp = biquad();
  let phase = 0;
  addMono(b, 0, 0.9, (t) => {
    phase += (TAU * (180 + 120 * Math.exp(-t / 0.02))) / SR;
    const thock = Math.sin(phase) * env(t, 0.001, 0.06) * 0.9 + bp(rnd() * 2 - 1, 'bp', 2400, 1.5) * env(t, 0.0003, 0.006) * 1.2;
    const sweep = Math.sin(TAU * (900 + 1400 * Math.min(1, t / 0.35)) * t) * env(t - 0.03, 0.08, 0.18) * 0.18;
    return thock + sweep;
  });
  return fades(normalize(b, 0.75), 0.3, 80);
}

/** Branded outro sting: warm chord swell + three-note bell motif + sub. */
function outroSting() {
  const b = buf(2.6);
  const chord = [174.61, 220.0, 261.63, 329.63, 392.0]; // Fmaj9 voicing
  chord.forEach((f, k) => {
    const lp = biquad();
    let ph = 0;
    addMono(b, 0, 2.6, (t) => {
      ph += (TAU * f * (1 + 0.0015 * Math.sin(TAU * 0.7 * t + k))) / SR;
      const saw = 2 * ((ph / TAU) % 1) - 1;
      return lp(saw, 'lp', 600 + 1400 * Math.exp(-t / 0.5), 0.6) * env(t, 0.06, 0.9) * 0.16;
    }, (k - 2) * 0.25);
  });
  [[0, 1046.5], [0.11, 1318.5], [0.22, 1568.0]].forEach(([s, f], i) => addMono(b, 0.05 + s, 2.2, (t) => bell(t, f, 0.7), (i - 1) * 0.3, 0.35));
  let ph = 0;
  addMono(b, 0, 1.6, (t) => { ph += (TAU * 87.3) / SR; return Math.sin(ph) * env(t, 0.01, 0.5) * 0.5; });
  return fades(normalize(b, 0.8), 1, 300);
}

/** Rising swell used before reveals (filtered noise + pitch riser). */
function riser(seconds = 1.0) {
  const b = buf(seconds);
  const rnd = mulberry32(44);
  const bp = biquad(), bpr = biquad();
  let ph = 0;
  for (let i = 0; i < b.L.length; i++) {
    const t = i / SR, p = t / seconds;
    const a = Math.pow(p, 2.4);
    const n = rnd() * 2 - 1;
    ph += (TAU * (300 + 900 * p * p)) / SR;
    const tone = Math.sin(ph) * 0.08 * a;
    b.L[i] = bp(n, 'bp', 400 + 5000 * p * p, 1.2) * a + tone;
    b.R[i] = bpr(n, 'bp', 420 + 5200 * p * p, 1.2) * a + tone;
  }
  return fades(normalize(b, 0.7), 5, 15);
}

// ───────────────────────────────────────────── background rhythm beds (120 BPM → 30 frames/beat @ 60fps)

function kick(b, at, gain = 1) {
  let ph = 0;
  addMono(b, at, 0.35, (t) => {
    ph += (TAU * (48 + 110 * Math.exp(-t / 0.03))) / SR;
    return softClip(Math.sin(ph) * env(t, 0.001, 0.12) * 1.4, 1.8) * 0.9;
  }, 0, gain);
}
function hat(b, at, gain, seed, pan = 0.2) {
  const rnd = mulberry32(seed), hp = biquad();
  addMono(b, at, 0.06, (t) => hp(rnd() * 2 - 1, 'hp', 8200, 0.8) * env(t, 0.0005, 0.012), pan, gain);
}
function pluck(b, at, f, gain, pan = 0) {
  const lp = biquad();
  let ph = 0;
  addMono(b, at, 0.5, (t) => {
    ph += (TAU * f) / SR;
    const sq = Math.sin(ph) + 0.35 * Math.sin(ph * 2) + 0.15 * Math.sin(ph * 3);
    return lp(sq, 'lp', 900 + 3000 * Math.exp(-t / 0.05), 0.8) * env(t, 0.002, 0.11);
  }, pan, gain);
}
function pad(b, start, seconds, freqs, cutoffFn, gain) {
  freqs.forEach((f, k) => {
    const lp = biquad();
    let ph = 0, ph2 = 0;
    addMono(b, start, seconds, (t) => {
      ph += (TAU * f * 1.003) / SR; ph2 += (TAU * f * 0.997) / SR;
      const s = (2 * ((ph / TAU) % 1) - 1) + (2 * ((ph2 / TAU) % 1) - 1);
      const fade = Math.min(1, t / 0.6) * Math.min(1, (seconds - t) / 0.8);
      return lp(s, 'lp', cutoffFn(start + t), 0.7) * fade * 0.5;
    }, (k % 2 ? 0.35 : -0.35), gain);
  });
}

function bedVault() {
  const D = 11.2, beat = 0.5;
  const b = buf(D);
  // Pad: Dm9 colour, filter opens through the build, closes in the decel, opens again at reveal.
  const cutoff = (t) => (t < 2.5 ? 350 + 900 * (t / 2.5) : t < 5.2 ? 1250 - 700 * ((t - 2.5) / 2.7) : t < 9.5 ? 1500 : 1500 - 900 * ((t - 9.5) / 1.7));
  pad(b, 0, D, [146.83, 174.61, 220.0, 261.63, 329.63], cutoff, 0.09);
  for (let t = 0.75; t < D - 0.3; t += beat / 2) {
    const beatIdx = Math.round((t - 0.75) / (beat / 2));
    const inDecel = t >= 2.5 && t < 5.2;
    const inPanel = t >= 5.2 && t < 9.5;
    if (beatIdx % 2 === 0 && !inDecel && t < 9.5) kick(b, t, t < 2.5 ? 0.45 : 0.6);
    if (beatIdx % 2 === 1 && t < 9.5) hat(b, t, inDecel ? 0.05 : 0.12, 100 + beatIdx);
    if (inPanel && beatIdx % 4 === 3) pluck(b, t, [293.66, 349.23, 440.0, 392.0][(beatIdx >> 2) % 4], 0.12, 0.3);
  }
  return fades(normalize(b, 0.7), 20, 400);
}

function bedCheckout() {
  const D = 10.2, beat = 0.5;
  const b = buf(D);
  const cutoff = (t) => (t < 1.5 ? 700 : t < 2.3 ? 700 + 1800 * ((t - 1.5) / 0.8) : t < 7.2 ? 2000 : 2000 - 1200 * ((t - 7.2) / 3));
  pad(b, 0, D, [196.0, 246.94, 293.66, 369.99, 440.0], cutoff, 0.075); // Gmaj9 — brighter atmosphere
  const notes = [587.33, 739.99, 880.0, 739.99, 659.25, 739.99, 880.0, 987.77];
  for (let t = 0; t < D - 0.3; t += beat / 2) {
    const i = Math.round(t / (beat / 2));
    const inTransition = t >= 1.5 && t < 2.3;
    if (i % 2 === 0 && !inTransition && t < 7.2) kick(b, t, 0.5);
    if (i % 2 === 1 && t < 7.4) hat(b, t, 0.1, 300 + i, -0.2);
    if (t >= 2.3 && t < 7.2 && i % 2 === 1) pluck(b, t, notes[(i >> 1) % notes.length], 0.07, i % 4 === 1 ? 0.35 : -0.35);
  }
  return fades(normalize(b, 0.7), 20, 400);
}


// ───────────────────────────────────────────── Launch Case additions
// (appended — the generators above are untouched, so existing files stay byte-identical)

/** Latch release: two metallic snaps + spring ring + low clunk. */
function unlock() {
  const b = buf(0.7);
  const rnd = mulberry32(501);
  const bp = biquad(), bp2 = biquad();
  const snap = (t) => {
    const n = (rnd() * 2 - 1);
    return bp(n, 'bp', 4200, 1.4) * env(t, 0.0002, 0.004) * 2.4 + bp2(n, 'bp', 1500, 1.1) * env(t, 0.0003, 0.012) * 1.1;
  };
  addMono(b, 0, 0.3, (t) => snap(t) + (Math.sin(TAU * 2210 * t) * 0.3 + Math.sin(TAU * 3170 * t) * 0.16) * env(t, 0.0004, 0.09)
    + Math.sin(TAU * (120 + 90 * Math.exp(-t / 0.01)) * t) * env(t, 0.001, 0.045) * 0.8, -0.1);
  addMono(b, 0.055, 0.4, (t) => snap(t) * 0.8 + Math.sin(TAU * 2640 * t) * 0.18 * env(t, 0.0004, 0.12), 0.12);
  return fades(normalize(b, 0.82), 0.2, 40);
}

/** Lid opening: airy lift + soft weighted swing + hinge stop thump. */
function lidOpen() {
  const D = 1.3, b = buf(D);
  const rnd = mulberry32(502);
  const lp = biquad(), lpr = biquad(), bp = biquad();
  let ph = 0;
  for (let i = 0; i < b.L.length; i++) {
    const t = i / SR, p = t / D;
    const air = Math.sin(Math.min(1, p / 0.42) * Math.PI * 0.5) * Math.pow(Math.max(0, 1 - (p - 0.42) / 0.58), 1.8) * (p < 0.42 ? 1 : 1);
    const n = rnd() * 2 - 1;
    const cut = 300 + 2200 * Math.sin(Math.min(1, p / 0.45) * Math.PI * 0.5);
    ph += (TAU * (58 + 30 * p)) / SR;
    const body = Math.sin(ph) * env(t - 0.05, 0.12, 0.35) * 0.35;
    const stopT = t - 0.5;
    const thump = stopT > 0 ? (Math.sin(TAU * (75 + 60 * Math.exp(-stopT / 0.02)) * stopT) * env(stopT, 0.001, 0.09) * 0.8 + bp(n, 'bp', 900, 0.9) * env(stopT, 0.0005, 0.02) * 0.5) : 0;
    b.L[i] = lp(n, 'lp', cut, 0.7) * air * 0.9 + body + thump;
    b.R[i] = lpr(n, 'lp', cut * 1.05, 0.7) * air * 0.9 + body + thump;
  }
  return fades(normalize(b, 0.8), 4, 120);
}

/** Card swish: short, bright, airy. */
const swish = (seed) => whoosh(0.38, 700, 5600, seed, 0.38);

/** Shimmer: seeded cloud of high glassy grains over soft air. */
function shimmer() {
  const D = 1.9, b = buf(D);
  const rnd = mulberry32(503);
  const scale = [1760, 1975.5, 2349.3, 2637, 2960, 3520, 3951, 4698.6];
  for (let k = 0; k < 34; k++) {
    const at = 0.02 + Math.pow(rnd(), 1.4) * 1.2;
    const f = scale[Math.floor(rnd() * scale.length)];
    const pan = rnd() * 1.6 - 0.8;
    addMono(b, at, 0.6, (t) => (Math.sin(TAU * f * t) + 0.3 * Math.sin(TAU * f * 2.01 * t)) * env(t, 0.003, 0.09 + rnd() * 0.0001), pan, 0.16);
  }
  const hp = biquad(), hpr = biquad();
  for (let i = 0; i < b.L.length; i++) {
    const t = i / SR, a = Math.sin(Math.min(1, t / 0.5) * Math.PI * 0.5) * Math.exp(-Math.max(0, t - 0.5) / 0.4) * 0.12;
    b.L[i] += hp(rnd() * 2 - 1, 'hp', 7000, 0.7) * a;
    b.R[i] += hpr(rnd() * 2 - 1, 'hp', 7000, 0.7) * a;
  }
  return fades(normalize(b, 0.6), 2, 300);
}

/** Reward reveal: bright major swell + rising bell motif + sub bloom. */
function rewardReveal() {
  const D = 2.6, b = buf(D);
  [261.63, 329.63, 392.0, 493.88, 587.33].forEach((f, k) => {
    const lp = biquad();
    let ph = 0;
    addMono(b, 0, D, (t) => {
      ph += (TAU * f * (1 + 0.002 * Math.sin(TAU * 0.9 * t + k))) / SR;
      const saw = 2 * ((ph / TAU) % 1) - 1;
      return lp(saw, 'lp', 900 + 2600 * env(t, 0.25, 0.8), 0.6) * env(t, 0.12, 1.1) * 0.14;
    }, (k - 2) * 0.28);
  });
  [[0.0, 1046.5], [0.09, 1318.5], [0.18, 1568.0], [0.27, 2093.0]].forEach(([s, f], i) => addMono(b, 0.04 + s, 2.0, (t) => bell(t, f, 0.75), (i - 1.5) * 0.25, 0.32));
  let ph = 0;
  addMono(b, 0, 1.4, (t) => { ph += (TAU * (65.4 + 20 * Math.exp(-t / 0.05))) / SR; return Math.sin(ph) * env(t, 0.004, 0.45) * 0.55; });
  return fades(normalize(b, 0.8), 1, 400);
}

/** Deep impact: lower, longer boom with a saturated layer for small speakers. */
function deepImpact() {
  const D = 2.6, b = buf(D);
  const rnd = mulberry32(504);
  const lp = biquad(), lpr = biquad(), bp = biquad();
  let phase = 0;
  for (let i = 0; i < b.L.length; i++) {
    const t = i / SR;
    const f = 34 + 80 * Math.exp(-t / 0.09);
    phase += (TAU * f) / SR;
    const sub = Math.sin(phase) * env(t, 0.003, 0.7);
    const harm = softClip(Math.sin(phase) * 3, 3) * env(t, 0.002, 0.22) * 0.32;
    const n = rnd() * 2 - 1;
    const crack = bp(n, 'bp', 1400, 0.7) * env(t, 0.0005, 0.025) * 1.3;
    const tailL = lp(n, 'lp', 260 + 500 * Math.exp(-t / 0.3), 0.7) * env(t, 0.02, 0.8) * 0.5;
    const tailR = lpr(rnd() * 2 - 1, 'lp', 260 + 500 * Math.exp(-t / 0.3), 0.7) * env(t, 0.02, 0.8) * 0.5;
    b.L[i] = softClip(sub + harm + crack + tailL, 1.25);
    b.R[i] = softClip(sub + harm + crack + tailR, 1.25);
  }
  return fades(normalize(b, 0.88), 0.3, 500);
}

/** Long riser (≈1.5 s): filtered noise + gliding tone + accelerating tremolo. */
function riserLong(seconds = 1.5) {
  const b = buf(seconds);
  const rnd = mulberry32(505);
  const bp = biquad(), bpr = biquad();
  let ph = 0, ph2 = 0, trem = 0;
  for (let i = 0; i < b.L.length; i++) {
    const t = i / SR, p = t / seconds;
    const a = Math.pow(p, 2.0);
    trem += (TAU * (4 + 22 * p * p)) / SR;
    const tr = 0.75 + 0.25 * Math.sin(trem);
    ph += (TAU * (180 + 720 * p * p)) / SR;
    ph2 += (TAU * (270 + 1080 * p * p)) / SR;
    const tone = (Math.sin(ph) + 0.5 * Math.sin(ph2)) * 0.09 * a * tr;
    const n = rnd() * 2 - 1;
    b.L[i] = bp(n, 'bp', 300 + 6200 * p * p, 1.1) * a * tr + tone;
    b.R[i] = bpr(n, 'bp', 320 + 6400 * p * p, 1.1) * a * tr + tone;
  }
  return fades(normalize(b, 0.72), 5, 12);
}

/** Launch bed (15.2 s): sections follow the ad's scene timing. */
function bedLaunch() {
  const D = 15.2, beat = 0.45; // ≈133 BPM
  const b = buf(D);
  const cutoff = (t) =>
    t < 1.8 ? 500 + 300 * (t / 1.8)
      : t < 3.6 ? 1500
        : t < 5.0 ? 1500 - 900 * ((t - 3.6) / 1.4)
          : t < 7.8 ? 600 + 1400 * ((t - 5.0) / 2.8)
            : t < 12.5 ? 2100
              : 2100 - 1500 * ((t - 12.5) / 2.7);
  pad(b, 0, D, [110.0, 164.81, 196.0, 246.94, 329.63], cutoff, 0.085); // Am(add9) colour
  const arp = [440.0, 523.25, 659.25, 783.99, 659.25, 523.25];
  for (let t = 0; t < D - 0.3; t += beat / 2) {
    const i = Math.round(t / (beat / 2));
    const hook = t < 1.8, bogo = t >= 1.8 && t < 3.6, antic = t >= 3.6 && t < 5.0, kase = t >= 5.0 && t < 7.8;
    const show = t >= 7.8 && t < 12.5;
    if (hook && i % 2 === 0) kick(b, t, 0.35);
    if (bogo && i % 2 === 0) kick(b, t, 0.55);
    if (kase && i % 4 === 0 && t > 6.0) kick(b, t, 0.45);
    if (show && i % 2 === 0) kick(b, t, 0.55);
    if ((hook || bogo || show) && i % 2 === 1) hat(b, t, show ? 0.12 : 0.08, 700 + i);
    if (antic && i % 1 === 0) hat(b, t, 0.03 + 0.08 * ((t - 3.6) / 1.4), 800 + i, i % 2 ? 0.3 : -0.3);
    if (show && i % 2 === 1) pluck(b, t, arp[(i >> 1) % arp.length], 0.06, i % 4 === 1 ? 0.35 : -0.35);
  }
  return fades(normalize(b, 0.7), 20, 600);
}

// ───────────────────────────────────────────── write everything
console.log('Generating original sound design → public/sounds');
writeWav('tick-a.wav', tick(1.0, 11));
writeWav('tick-b.wav', tick(1.07, 12));
writeWav('tick-c.wav', tick(0.94, 13));
writeWav('tick-lock.wav', lock());
writeWav('whoosh.wav', whoosh(0.85, 250, 2600, 21));
writeWav('whoosh-short.wav', whoosh(0.45, 400, 3400, 22, 0.45));
writeWav('whoosh-deep.wav', whoosh(1.1, 120, 1500, 23, 0.6));
writeWav('impact.wav', impact());
writeWav('pop.wav', pop(9, 1));
writeWav('pop-high.wav', pop(10, 1.35));
writeWav('chime.wav', chime());
writeWav('select.wav', select());
writeWav('riser.wav', riser(1.0));
writeWav('outro.wav', outroSting());
writeWav('bed-vault.wav', bedVault());
writeWav('bed-checkout.wav', bedCheckout());
writeWav('unlock.wav', unlock());
writeWav('lid-open.wav', lidOpen());
writeWav('swish-a.wav', swish(601));
writeWav('swish-b.wav', swish(602));
writeWav('shimmer.wav', shimmer());
writeWav('reward-reveal.wav', rewardReveal());
writeWav('deep-impact.wav', deepImpact());
writeWav('riser-long.wav', riserLong(1.5));
writeWav('bed-launch.wav', bedLaunch());
console.log('Done.');
