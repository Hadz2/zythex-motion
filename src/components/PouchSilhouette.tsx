import React from 'react';
import { Img } from 'remotion';
import { LogoMark } from './Logo';
import { resolveAsset } from '../utils/assets';

/**
 * Stylised, low-contrast stand-up pouch — a branded product silhouette that
 * sits behind the carousel. Replace with a product render via public/images.
 */
export const PouchSilhouette: React.FC<{ width: number; base: string; light: string; markColor: string; opacity?: number; logoSrc?: string | null }> = ({ width, base, light, markColor, opacity = 1, logoSrc }) => {
  const h = width * 1.4;
  return (
    <div style={{ position: 'relative', width, height: h, opacity }}>
      <svg width={width} height={h} viewBox="0 0 400 560" style={{ position: 'absolute', inset: 0 }}>
        <defs>
          <linearGradient id="pouchBody" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={light} />
            <stop offset="0.55" stopColor={base} />
            <stop offset="1" stopColor={base} stopOpacity="0.6" />
          </linearGradient>
          <linearGradient id="pouchSheen" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#fff" stopOpacity="0" />
            <stop offset="0.5" stopColor="#fff" stopOpacity="0.07" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
        </defs>
        {/* body */}
        <path
          d="M40 30 Q40 18 52 18 L348 18 Q360 18 360 30 L366 470 Q368 520 330 532 Q200 556 70 532 Q32 520 34 470 Z"
          fill="url(#pouchBody)"
        />
        {/* heat seal */}
        <rect x="40" y="18" width="320" height="42" rx="10" fill="#fff" opacity="0.05" />
        {[...Array(26)].map((_, i) => (
          <line key={i} x1={54 + i * 11.6} y1={26} x2={54 + i * 11.6} y2={52} stroke="#fff" strokeOpacity="0.06" strokeWidth="2" />
        ))}
        {/* tear notch */}
        <path d="M40 74 L52 80 L40 86" fill="none" stroke="#fff" strokeOpacity="0.12" strokeWidth="2" />
        {/* zipper */}
        <line x1="46" y1="100" x2="354" y2="100" stroke="#fff" strokeOpacity="0.1" strokeWidth="3" />
        {/* gusset */}
        <path d="M44 470 Q200 438 356 470" fill="none" stroke="#000" strokeOpacity="0.18" strokeWidth="3" />
        {/* sheen */}
        <rect x="90" y="18" width="110" height="520" fill="url(#pouchSheen)" />
        {/* label panel */}
        <rect x="92" y="200" width="216" height="180" rx="18" fill="#fff" opacity="0.04" />
      </svg>
      <div style={{ position: 'absolute', left: '50%', top: '43%', transform: 'translate(-50%, -50%)', opacity: 0.22 }}>
        {logoSrc ? (
          <Img src={resolveAsset(logoSrc)} style={{ width: width * 0.56, height: 'auto', display: 'block', filter: 'brightness(0) invert(1)' }} />
        ) : (
          <LogoMark size={width * 0.24} color={markColor} strokeWidth={6} />
        )}
      </div>
    </div>
  );
};
