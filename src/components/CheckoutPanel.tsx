import React from 'react';
import { interpolateColors } from 'remotion';
import type { BrandColors } from '../config/brand';
import { fontStack } from '../config/brand';
import type { Product } from '../config/checkout';
import { EASE } from '../animations/easings';
import { progress } from '../animations/motion';
import { alpha } from '../utils/color';
import { formatCents, type PriceBreakdown } from '../utils/pricing';
import { PriceTransition } from './PriceTransition';
import { SavingsBadge } from './SavingsBadge';

export type CheckoutBeats = {
  banner: number;
  rows: number;
  rowStep: number;
  discount: number;
  strike: [number, number];
  count: [number, number];
  badge: number;
};

export const PANEL_W = 800;

/** Product placeholder thumbnail — replace with product photography. */
const ProductThumb: React.FC<{ colors: BrandColors; variant: number }> = ({ colors, variant }) => (
  <div
    style={{
      width: 112,
      height: 112,
      borderRadius: 26,
      background: `linear-gradient(160deg, ${colors.softMint} 0%, ${alpha(colors.brightAqua, 0.35)} 100%)`,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
      boxShadow: `inset 0 0 0 1px ${alpha(colors.primaryTeal, 0.15)}`,
    }}
  >
    <svg width="58" height="78" viewBox="0 0 58 78">
      <path d="M6 6 Q6 3 9 3 L49 3 Q52 3 52 6 L53 66 Q53 73 47 74 Q29 77 11 74 Q5 73 5 66 Z" fill={variant % 2 ? colors.darkTeal : colors.primaryTeal} />
      <rect x="6" y="3" width="46" height="8" rx="3" fill="#fff" opacity="0.18" />
      <rect x="14" y="28" width="30" height="24" rx="5" fill="#fff" opacity={0.9} />
      <rect x="19" y="35" width="20" height="3.5" rx="1.75" fill={colors.darkTeal} opacity="0.7" />
      <rect x="19" y="42" width="13" height="3.5" rx="1.75" fill={colors.darkTeal} opacity="0.4" />
    </svg>
  </div>
);

/**
 * Premium floating checkout summary. Purely illustrative — no controls,
 * no inputs, nothing that looks tappable.
 */
export const CheckoutPanel: React.FC<{
  frame: number;
  colors: BrandColors;
  currency: string;
  products: Product[];
  breakdown: PriceBreakdown;
  notification: string;
  discountLabel: string;
  savingsText: string;
  beats: CheckoutBeats;
}> = ({ frame, colors: c, currency, products, breakdown, notification, discountLabel, savingsText, beats }) => {
  const muted = alpha(c.ink, 0.5);
  const bannerP = progress(frame, beats.banner, beats.banner + 22, EASE.out);
  const discountP = progress(frame, beats.discount, beats.discount + 18, EASE.out);
  const badgeSpace = progress(frame, beats.badge - 6, beats.badge + 10, EASE.out);
  const rowIn = (i: number) => progress(frame, beats.rows + i * beats.rowStep, beats.rows + i * beats.rowStep + 20, EASE.out);
  const productRows = products.slice(0, 3);
  const subRowIdx = productRows.length;
  const totalRowIdx = productRows.length + 1;
  const totalHighlight = progress(frame, beats.count[0], beats.count[1], EASE.inOutSoft);

  const row = (i: number, children: React.ReactNode, extra?: React.CSSProperties) => {
    const p = rowIn(i);
    return <div style={{ opacity: p, transform: `translateX(${(1 - p) * 64}px)`, ...extra }}>{children}</div>;
  };

  return (
    <div
      style={{
        width: PANEL_W,
        background: c.white,
        borderRadius: 52,
        border: `3px solid ${c.darkTeal}`,
        boxShadow: [`0 12px 0 ${c.darkTeal}`, `0 14px 0 ${alpha(c.deepOcean, 0.6)}`, `0 50px 90px ${alpha(c.deepOcean, 0.22)}`, `0 20px 40px ${alpha(c.deepOcean, 0.12)}`].join(', '),
        padding: '44px 48px 40px',
        fontFamily: fontStack,
        color: c.ink,
        overflow: 'hidden',
      }}
    >
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <div style={{ fontWeight: 800, fontSize: 44, letterSpacing: -0.8 }}>Order summary</div>
        <div style={{ fontWeight: 600, fontSize: 26, color: muted }}>{productRows.length} items</div>
      </div>

      {/* Promotional notification banner — expands into place */}
      <div style={{ height: 116 * bannerP, overflow: 'hidden', marginTop: 26 * bannerP }}>
        <div
          style={{
            height: 100,
            borderRadius: 24,
            background: `linear-gradient(90deg, ${c.softMint} 0%, ${alpha(c.brightAqua, 0.28)} 100%)`,
            boxShadow: `inset 0 0 0 1.5px ${alpha(c.primaryTeal, 0.25)}`,
            display: 'flex',
            alignItems: 'center',
            gap: 18,
            padding: '0 26px',
            transform: `scaleX(${0.85 + 0.15 * bannerP})`,
            transformOrigin: 'left center',
            opacity: bannerP,
          }}
        >
          <div style={{ width: 50, height: 50, borderRadius: 14, background: c.primaryTeal, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <svg width="28" height="28" viewBox="0 0 24 24">
              <path d="M3 12 V4 a1 1 0 0 1 1 -1 H12 L21 12 L12 21 Z" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinejoin="round" />
              <circle cx="8" cy="8" r="1.8" fill="#fff" />
            </svg>
          </div>
          <div style={{ fontWeight: 700, fontSize: 29, color: c.darkTeal, lineHeight: 1.15 }}>{notification}</div>
        </div>
      </div>

      {/* Products */}
      <div style={{ marginTop: 14 }}>
        {productRows.map((p, i) =>
          row(
            i,
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 26, padding: '20px 0', borderBottom: i < productRows.length - 1 ? `1.5px solid ${alpha(c.ink, 0.07)}` : undefined }}>
              <ProductThumb colors={c} variant={i} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 700, fontSize: 36, letterSpacing: -0.4, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.name}</div>
                <div style={{ fontWeight: 500, fontSize: 25, color: muted, marginTop: 6 }}>{p.detail}</div>
              </div>
              <div style={{ fontWeight: 700, fontSize: 36, fontVariantNumeric: 'tabular-nums' }}>{formatCents(p.priceCents, currency)}</div>
            </div>,
          ),
        )}
      </div>

      <div style={{ height: 2, background: alpha(c.ink, 0.08), margin: '18px 0 22px', transform: `scaleX(${rowIn(subRowIdx)})`, transformOrigin: 'left' }} />

      {/* Subtotal */}
      {row(
        subRowIdx,
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 31, fontWeight: 500, color: alpha(c.ink, 0.65) }}>
          <span>Subtotal</span>
          <span style={{ fontVariantNumeric: 'tabular-nums', color: c.ink, fontWeight: 600 }}>{formatCents(breakdown.subtotalCents, currency)}</span>
        </div>,
      )}

      {/* Discount line */}
      <div style={{ height: 58 * discountP, overflow: 'hidden' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            height: 58,
            fontSize: 31,
            fontWeight: 700,
            color: c.primaryTeal,
            opacity: discountP,
            transform: `translateX(${(1 - discountP) * -50}px)`,
          }}
        >
          <span style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ width: 12, height: 12, borderRadius: 3, background: c.brightAqua, transform: 'rotate(45deg)' }} />
            {discountLabel}
          </span>
          <span style={{ fontVariantNumeric: 'tabular-nums' }}>−{formatCents(breakdown.savingsCents, currency)}</span>
        </div>
      </div>

      <div style={{ height: 2, background: alpha(c.ink, 0.08), margin: '26px 0 0', transform: `scaleX(${rowIn(totalRowIdx)})`, transformOrigin: 'left' }} />

      {/* Total */}
      {row(
        totalRowIdx,
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', paddingTop: 54 }}>
          <span style={{ fontWeight: 800, fontSize: 46, letterSpacing: -0.6, paddingBottom: 6, color: interpolateColors(totalHighlight, [0, 1], [c.ink, c.darkTeal]) }}>Total</span>
          <PriceTransition
            frame={frame}
            fromCents={breakdown.subtotalCents}
            toCents={breakdown.totalCents}
            currency={currency}
            strike={beats.strike}
            count={beats.count}
            inkColor={c.ink}
            newColor={c.primaryTeal}
            mutedColor={alpha(c.ink, 0.42)}
            fontSize={84}
          />
        </div>,
      )}

      {/* Savings badge */}
      <div style={{ height: 118 * badgeSpace, display: 'flex', justifyContent: 'flex-end', alignItems: 'flex-end' }}>
        <SavingsBadge start={beats.badge} text={savingsText} bg={`linear-gradient(135deg, ${c.primaryTeal} 0%, ${c.darkTeal} 100%)`} fg={c.white} checkBg={c.white} checkFg={c.primaryTeal} />
      </div>
    </div>
  );
};
