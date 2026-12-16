import React from 'react';
import { alpha } from '../utils/color';
import { getTuning } from '../engine/tuning';

/**
 * Sophisticated radial sunburst: fine low-contrast rays (repeating conic
 * gradient) under a radial vignette, slowly rotating. Not a cartoon starburst.
 */
export const RadialBurst: React.FC<{
  frame: number;
  intensity: number;
  center: { x: number; y: number };
  rayColor: string;
  glowColor: string;
  rays?: number;
  speed?: number;
}> = ({ frame, intensity, center, rayColor, glowColor, rays = 36, speed = 0.06 }) => {
  const g = getTuning().glow;
  if (g !== 1) intensity = Math.min(1, intensity * g);
  if (intensity <= 0) return null;
  const step = 360 / rays;
  const rot = frame * speed;
  return (
    <div style={{ position: 'absolute', inset: 0, opacity: intensity, pointerEvents: 'none' }}>
      <div
        style={{
          position: 'absolute',
          left: center.x - 1400,
          top: center.y - 1400,
          width: 2800,
          height: 2800,
          transform: `rotate(${rot}deg) scale(${0.9 + 0.1 * intensity})`,
          background: `repeating-conic-gradient(from 0deg, ${alpha(rayColor, 0.13)} 0deg ${step * 0.42}deg, ${alpha(rayColor, 0)} ${step * 0.5}deg ${step}deg)`,
          WebkitMaskImage: 'radial-gradient(circle at 50% 50%, rgba(0,0,0,0.9) 0%, rgba(0,0,0,0.6) 12%, rgba(0,0,0,0.25) 28%, rgba(0,0,0,0.08) 40%, transparent 50%)',
          maskImage: 'radial-gradient(circle at 50% 50%, rgba(0,0,0,0.9) 0%, rgba(0,0,0,0.6) 12%, rgba(0,0,0,0.25) 28%, rgba(0,0,0,0.08) 40%, transparent 50%)',
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: center.x - 700,
          top: center.y - 700,
          width: 1400,
          height: 1400,
          background: `radial-gradient(circle, ${alpha(glowColor, 0.32)} 0%, ${alpha(glowColor, 0.1)} 35%, transparent 65%)`,
        }}
      />
    </div>
  );
};

/** Thin expanding light ring for impacts. */
export const LightRing: React.FC<{ frame: number; start: number; duration?: number; center: { x: number; y: number }; color: string; maxRadius?: number; width?: number }> = ({
  frame,
  start,
  duration = 42,
  center,
  color,
  maxRadius = 760,
  width = 3,
}) => {
  const t = (frame - start) / duration;
  if (t < 0 || t > 1) return null;
  const e = 1 - Math.pow(1 - t, 3);
  const r = 60 + (maxRadius - 60) * e;
  const o = Math.min(1, (1 - t) * (1 - t) * Math.min(1, t * 8) * getTuning().glow);
  return (
    <div
      style={{
        position: 'absolute',
        left: center.x - r,
        top: center.y - r,
        width: r * 2,
        height: r * 2,
        borderRadius: '50%',
        border: `${width * (1.6 - e)}px solid ${alpha(color, 0.9 * o)}`,
        boxShadow: `0 0 30px ${alpha(color, 0.35 * o)}, inset 0 0 30px ${alpha(color, 0.2 * o)}`,
        pointerEvents: 'none',
      }}
    />
  );
};
