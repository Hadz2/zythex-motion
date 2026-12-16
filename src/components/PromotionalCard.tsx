import React from 'react';
import type { BrandColors } from '../config/brand';
import { fontStack } from '../config/brand';
import type { CardContent, CardTheme } from '../config/vault';
import { alpha } from '../utils/color';

type Theme = { top: string; bottom: string; border: string; accent: string; label: string; text: string; valueGradient?: string };

/** Coordinated card palette — muted, premium tones that sit together on deep teal. */
export function cardTheme(theme: CardTheme, c: BrandColors): Theme {
  switch (theme) {
    case 'silver':
      return { top: '#EEF2F3', bottom: '#BCC7CB', border: 'rgba(255,255,255,0.7)', accent: '#7E8D93', label: '#4B5A5F', text: c.ink };
    case 'emerald':
      return { top: '#17775A', bottom: '#0A4636', border: 'rgba(120,240,190,0.35)', accent: '#43D89B', label: '#9DEFCB', text: '#FFFFFF' };
    case 'blue':
      return { top: '#2A5C9E', bottom: '#142F57', border: 'rgba(140,190,255,0.35)', accent: '#63A8FF', label: '#B5D4FF', text: '#FFFFFF' };
    case 'purple':
      return { top: '#57398C', bottom: '#2A1A4A', border: 'rgba(200,170,255,0.35)', accent: '#B892FF', label: '#D9C6FF', text: '#FFFFFF' };
    case 'aqua':
      return { top: '#2FC4BC', bottom: c.primaryTeal, border: 'rgba(255,255,255,0.45)', accent: c.softMint, label: c.deepOcean, text: c.deepOcean };
    case 'gold':
      return { top: '#F2D79A', bottom: '#BE9445', border: 'rgba(255,240,200,0.7)', accent: '#7A5A1E', label: '#6B4E16', text: '#2B1F07' };
    case 'featured':
    default:
      return {
        top: c.darkTeal,
        bottom: c.deepOcean,
        border: c.gold,
        accent: c.gold,
        label: c.gold,
        text: '#FFFFFF',
        valueGradient: `linear-gradient(180deg, #FFF4D6 0%, ${c.gold} 55%, #B98A34 100%)`,
      };
  }
}

/** Deterministic text fitting: shrink long words so they never clip. */
const fit = (text: string, max: number, box: number, em = 0.66) => Math.min(max, box / Math.max(1, text.length * em));

export const PromotionalCard: React.FC<{
  content: CardContent;
  colors: BrandColors;
  width: number;
  height: number;
  /** 0 = normal, 1 = fully dimmed (used when another card is featured). */
  dim?: number;
  /** Extra shadow lift 0–1. */
  lift?: number;
  /** Opacity of the inner content (used during the panel morph). */
  contentOpacity?: number;
  radius?: number;
}> = ({ content, colors, width, height, dim = 0, lift = 0, contentOpacity = 1, radius = 22 }) => {
  const t = cardTheme(content.theme, colors);
  const pad = 20;
  const inner = width - pad * 2;
  const valueSize = fit(content.value, 74, inner, content.value.length <= 3 ? 0.62 : 0.68);
  const unitSize = fit(content.unit, 40, inner, 0.68);
  const featured = content.theme === 'featured';
  return (
    <div
      style={{
        position: 'relative',
        width,
        height,
        borderRadius: radius,
        background: `linear-gradient(165deg, ${t.top} 0%, ${t.bottom} 100%)`,
        boxShadow: [
          `0 ${18 + lift * 30}px ${34 + lift * 50}px rgba(0, 12, 14, ${0.42 + lift * 0.2})`,
          `0 4px 10px rgba(0, 12, 14, 0.28)`,
          `inset 0 1px 0 rgba(255,255,255,${featured ? 0.25 : 0.45})`,
          `inset 0 0 0 ${featured ? 2 : 1}px ${t.border}`,
        ].join(', '),
        overflow: 'hidden',
        fontFamily: fontStack,
      }}
    >
      {/* top sheen — dimensional lighting */}
      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(255,255,255,0.16) 0%, rgba(255,255,255,0) 38%)' }} />
      {featured && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: `radial-gradient(120% 70% at 50% 0%, ${alpha(colors.brightAqua, 0.18)} 0%, transparent 60%)`,
          }}
        />
      )}
      <div style={{ position: 'absolute', inset: 0, padding: pad, display: 'flex', flexDirection: 'column', opacity: contentOpacity }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: t.label, fontWeight: 700, fontSize: 14, letterSpacing: 2.4, textTransform: 'uppercase' }}>
          <span style={{ width: 7, height: 7, borderRadius: featured ? 1 : 7, background: t.accent, transform: featured ? 'rotate(45deg)' : undefined }} />
          {content.label}
        </div>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', marginTop: 4 }}>
          <div
            style={{
              fontWeight: 900,
              fontSize: valueSize,
              lineHeight: 0.92,
              letterSpacing: -valueSize * 0.035,
              color: t.text,
              ...(t.valueGradient
                ? { backgroundImage: t.valueGradient, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' }
                : {}),
              paddingBottom: 2,
            }}
          >
            {content.value}
          </div>
          <div style={{ fontWeight: 900, fontSize: unitSize, lineHeight: 1, letterSpacing: -unitSize * 0.01, color: t.text, marginTop: 4 }}>{content.unit}</div>
        </div>
        <div style={{ color: t.text, opacity: 0.72, fontWeight: 600, fontSize: 16, marginBottom: 12 }}>{content.note}</div>
      </div>
      {/* coloured bottom accent */}
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 8, background: `linear-gradient(90deg, ${t.accent}, ${alpha(t.accent, 0.75)})` }} />
      {dim > 0 && <div style={{ position: 'absolute', inset: 0, background: `rgba(2, 20, 23, ${dim})` }} />}
    </div>
  );
};
