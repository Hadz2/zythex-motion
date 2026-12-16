import React from 'react';
import { Img } from 'remotion';
import { fontStack } from '../config/brand';
import type { BrandSettings } from '../config/brand';
import { resolveAsset } from '../utils/assets';

/**
 * Placeholder Zythex mark: a hexagonal cell enclosing a "Z" bond.
 * Replace via brand.logoSrc (preview editor → Logo, or config/brand.ts).
 */
export const LogoMark: React.FC<{ size: number; color: string; draw?: number; strokeWidth?: number }> = ({ size, color, draw = 1, strokeWidth = 7 }) => {
  const hexLen = 330;
  const zLen = 120;
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" style={{ overflow: 'visible', display: 'block' }}>
      <path
        d="M50 6 L88 28 L88 72 L50 94 L12 72 L12 28 Z"
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinejoin="round"
        strokeDasharray={hexLen}
        strokeDashoffset={hexLen * (1 - draw)}
      />
      <path
        d="M33 35 L67 35 L33 65 L67 65"
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth + 1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={zLen}
        strokeDashoffset={zLen * (1 - Math.min(1, Math.max(0, draw * 1.25 - 0.25)))}
      />
      <circle cx="88" cy="28" r={5.2 * Math.min(1, Math.max(0, draw * 2 - 1))} fill={color} />
      <circle cx="12" cy="72" r={5.2 * Math.min(1, Math.max(0, draw * 2 - 1))} fill={color} />
    </svg>
  );
};

type LogoProps = {
  brand: BrandSettings;
  color: string;
  /** Height of the mark in px; wordmark scales with it. */
  size: number;
  /** Is the background dark? (controls custom-logo tinting) */
  onDark?: boolean;
  layout?: 'horizontal' | 'stacked';
  showLabs?: boolean;
  draw?: number;
  /** 0–1 reveal of the wordmark (letters rise through a mask). */
  wordReveal?: number;
  style?: React.CSSProperties;
};

export const Logo: React.FC<LogoProps> = ({ brand, color, size, onDark = true, layout = 'horizontal', showLabs = true, draw = 1, wordReveal = 1, style }) => {
  if (brand.logoSrc) {
    // Official artwork (a wordmark). Revealed with a left→right wipe + rise so
    // the brand mark is never redrawn or re-typeset.
    const src = !onDark && brand.logoOnLightSrc ? brand.logoOnLightSrc : brand.logoSrc;
    const tint = onDark && brand.tintLogoOnDark && src === brand.logoSrc && !/white/i.test(src) ? 'brightness(0) invert(1)' : undefined;
    const h = layout === 'horizontal' ? size * 0.88 : size * 0.72;
    const wipe = Math.min(1, Math.max(0, Math.max(draw, wordReveal) * 1.08));
    return (
      <div style={{ display: 'inline-block', clipPath: `inset(-10% ${(1 - wipe) * 100}% -10% 0)`, transform: `translateY(${(1 - Math.min(1, draw * 1.4)) * size * 0.12}px)`, ...style }}>
        <Img src={resolveAsset(src)} style={{ height: h, width: 'auto', maxWidth: size * 6, objectFit: 'contain', display: 'block', filter: tint, opacity: Math.min(1, draw * 2) }} />
      </div>
    );
  }
  const letters = brand.brandName.toUpperCase().split('');
  const wordSize = layout === 'horizontal' ? size * 0.62 : size * 0.5;
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: layout === 'horizontal' ? 'row' : 'column',
        alignItems: 'center',
        gap: layout === 'horizontal' ? size * 0.3 : size * 0.24,
        color,
        fontFamily: fontStack,
        ...style,
      }}
    >
      <LogoMark size={size} color={color} draw={draw} />
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: layout === 'horizontal' ? 'flex-start' : 'center', lineHeight: 1 }}>
        <div style={{ display: 'flex', overflow: 'hidden', paddingBottom: wordSize * 0.06 }}>
          {letters.map((ch, i) => {
            const local = Math.min(1, Math.max(0, wordReveal * (letters.length + 3) / 4 - i / 4));
            const e = 1 - Math.pow(1 - local, 3);
            return (
              <span
                key={i}
                style={{
                  fontWeight: 900,
                  fontSize: wordSize,
                  letterSpacing: wordSize * 0.06,
                  display: 'inline-block',
                  transform: `translateY(${(1 - e) * 105}%)`,
                }}
              >
                {ch}
              </span>
            );
          })}
        </div>
        {showLabs && (
          <div
            style={{
              fontWeight: 500,
              fontSize: wordSize * 0.36,
              letterSpacing: wordSize * 0.36 * 0.62,
              marginTop: wordSize * 0.12,
              opacity: Math.min(1, Math.max(0, wordReveal * 2 - 1)),
              marginLeft: layout === 'horizontal' ? wordSize * 0.04 : wordSize * 0.36 * 0.62,
            }}
          >
            LABS
          </div>
        )}
      </div>
    </div>
  );
};
