import React from 'react';
import { AbsoluteFill } from 'remotion';
import { VIDEO } from '../config/video';
import { useTuning } from '../engine/tuning';
import { useQuality } from '../engine/quality';

/**
 * Virtual camera. Scales/translates the whole scene around a focal point,
 * with optional blur for push-through transitions. Values are per-frame.
 */
export const CameraZoom: React.FC<{
  scale: number;
  /** Focal point in composition pixels that stays fixed while zooming. */
  focus?: { x: number; y: number };
  /** Extra pan in px (applied after scale). */
  pan?: { x: number; y: number };
  rotate?: number;
  blur?: number;
  children: React.ReactNode;
}> = ({ scale, focus = { x: VIDEO.width / 2, y: VIDEO.height / 2 }, pan = { x: 0, y: 0 }, rotate = 0, blur = 0, children }) => {
  const t = useTuning();
  const quality = useQuality();
  const s = t.cameraZoom === 1 ? scale : 1 + (scale - 1) * t.cameraZoom;
  const px = pan.x * t.cameraMove;
  const py = pan.y * t.cameraMove;
  const b = blur * t.motionBlur;
  return (
    <AbsoluteFill
      style={{
        transformOrigin: `${focus.x}px ${focus.y}px`,
        transform: `translate(${px}px, ${py}px) scale(${s}) rotate(${rotate}deg)`,
        filter: b > 0.2 && quality !== 'performance' ? `blur(${b.toFixed(2)}px)` : undefined,
      }}
    >
      {children}
    </AbsoluteFill>
  );
};
