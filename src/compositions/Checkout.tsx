import React, { useMemo } from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { fontStack } from '../config/brand';
import { type CheckoutProps } from '../config/checkout';
import { VIDEO } from '../config/video';
import { EASE } from '../animations/easings';
import { clamp01, progress, springAt, SPRINGS } from '../animations/motion';
import { CHECKOUT_BEATS as B } from '../animations/checkoutChoreography';
import { checkoutSoundEvents } from '../audio/checkoutAudio';
import { useBrandFonts } from '../utils/fonts';
import { alpha } from '../utils/color';
import { computeBreakdown, fillTemplate } from '../utils/pricing';
import { renderRichText } from '../utils/richText';
import { fitFontSize } from '../utils/text';
import { AudioManager } from '../components/AudioManager';
import { styled, useTextStyle } from '../engine/textStyle';
import { CameraZoom } from '../components/CameraZoom';
import { CheckoutPanel, PANEL_W } from '../components/CheckoutPanel';
import { Checkmark } from '../components/Checkmark';
import { GradientText } from '../components/GradientText';
import { KineticTypography, MaskedLine } from '../components/KineticTypography';
import { LogoReveal } from '../components/LogoReveal';
import { MotionBlur } from '../components/MotionBlurTransition';
import { ShoppingBagIcon } from '../components/ShoppingBagIcon';

const CX = VIDEO.width / 2;
const PANEL_TOP = 470;
/** Approximate vertical centre of the panel's total row (zoom focus). */
const TOTAL_Y = 1330;

export const Checkout: React.FC<CheckoutProps & { __externalAudio?: boolean }> = (props) => {
  const tsHook = useTextStyle('hook.headline');
  const tsOff = useTextStyle('hook.off');
  const tsL1 = useTextStyle('kinetic.line1');
  const tsOutro = useTextStyle('outro.headline');
  const tsSup = useTextStyle('outro.supporting');
  useBrandFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const c = props.brand.colors;
  const breakdown = useMemo(() => computeBreakdown(props.products.slice(0, 3).map((p) => p.priceCents), props.discountPercent), [props.products, props.discountPercent]);
  const fill = (s: string) => fillTemplate(s, breakdown, props.currency);
  const events = useMemo(() => checkoutSoundEvents(props.products.length), [props.products.length]);
  const tealGradient = `linear-gradient(180deg, ${c.brightAqua} 0%, ${c.primaryTeal} 48%, ${c.darkTeal} 100%)`;

  // ── Scene 1–2: hook + camera push-through
  const pct = `${breakdown.percent}%`;
  const pctSize = fitFontSize(pct, 860, 470, -0.04);
  const pctSpring = springAt(frame, B.percent, fps, SPRINGS.pop);
  const pctV = (springAt(frame + 0.5, B.percent, fps, SPRINGS.pop) - springAt(frame - 0.5, B.percent, fps, SPRINGS.pop)) * 300;
  const anticip = progress(frame, B.pushAnticipation, B.push, EASE.inOutSoft) * (1 - progress(frame, B.push, B.push + 6, EASE.linear));
  const pushP = progress(frame, B.push, B.push + 34, EASE.inStrong);
  const hookScale = (1 - 0.03 * anticip) * (1 + 8 * Math.pow(pushP, 1.6));
  const hookBlur = 26 * Math.pow(pushP, 1.3);
  const hookOpacity = 1 - progress(frame, B.push + 16, B.push + 32, EASE.linear);
  const hookDrift = progress(frame, 0, B.push, EASE.outSoft);

  // ── Scene 3–4: cart
  const cartInP = progress(frame, B.cartIn - 6, B.cartIn + 30, EASE.out);
  const cartScaleIn = 0.62 + 0.38 * cartInP;
  const cartBlurIn = 18 * (1 - cartInP);
  const zoomP = progress(frame, B.zoom, B.zoom + 34, EASE.inOut);
  const cartOutP = progress(frame, B.cartOut, B.cartOut + 22, EASE.inStrong);
  const cartOutV = (progress(frame + 0.5, B.cartOut, B.cartOut + 22, EASE.inStrong) - progress(frame - 0.5, B.cartOut, B.cartOut + 22, EASE.inStrong)) * 2300;
  const pillS = springAt(frame, B.pill, fps, SPRINGS.pop);
  const pillCheck = progress(frame, B.pill + 8, B.pill + 26, EASE.inOutSoft);
  const pillFloat = Math.sin(frame / 22) * 5;

  // ── Scene 5: kinetic type
  const line1 = fill(props.closing.line1);
  const line2 = fill(props.closing.line2);
  const l1Size = fitFontSize(line1, 860, 150, -0.02);
  const l2Size = fitFontSize(line2, 860, 230, -0.03);
  const kOut = progress(frame, B.kineticOut, B.kineticOut + 16, EASE.inStrong);
  const kOutV = (progress(frame + 0.5, B.kineticOut, B.kineticOut + 16, EASE.inStrong) - progress(frame - 0.5, B.kineticOut, B.kineticOut + 16, EASE.inStrong)) * 700;
  const bagS = springAt(frame, B.bag, fps, SPRINGS.bouncy);
  const bagSwing = frame >= B.bag ? Math.sin((frame - B.bag) / 4.2) * 18 * Math.exp(-(frame - B.bag) / 22) : 0;
  const bagFloat = Math.sin((frame - B.bag) / 18) * 6 * clamp01((frame - B.bag) / 20);

  // ── Ambient light drift
  const drift = frame / VIDEO.fps;

  return (
    <AbsoluteFill style={{ backgroundColor: c.offWhite, fontFamily: fontStack, overflow: 'hidden' }}>
      {!props.__externalAudio && <AudioManager events={events} mix={props.audio} />}

      {/* Soft mint ambient lighting */}
      <AbsoluteFill
        style={{
          background: [
            `radial-gradient(55% 32% at ${78 + Math.sin(drift * 0.6) * 4}% ${12 + Math.cos(drift * 0.5) * 3}%, ${alpha(c.softMint, 1)} 0%, ${alpha(c.softMint, 0)} 100%)`,
            `radial-gradient(60% 35% at ${18 + Math.cos(drift * 0.4) * 5}% ${86 + Math.sin(drift * 0.5) * 3}%, ${alpha(c.brightAqua, 0.2)} 0%, ${alpha(c.brightAqua, 0)} 100%)`,
            `radial-gradient(70% 45% at 50% 48%, ${alpha(c.white, 0.9)} 0%, ${alpha(c.white, 0)} 100%)`,
          ].join(', '),
        }}
      />
      <PaperTexture />

      {/* SCENE 3–4 — Checkout */}
      {frame >= B.cartIn - 6 && frame < B.cartOut + 24 && (
        <CameraZoom scale={cartScaleIn * (1 + 0.12 * zoomP)} focus={{ x: CX, y: TOTAL_Y }} pan={{ x: -20 * zoomP, y: -220 * zoomP }} blur={cartBlurIn}>
          <MotionBlur vy={cartOutV} shutter={0.35} style={{ position: 'absolute', inset: 0 }}>
            <AbsoluteFill style={{ opacity: clamp01(cartInP * 2.5), transform: `translateY(${-2300 * cartOutP}px) rotate(${-4 * cartOutP}deg)`, transformOrigin: `${CX}px ${TOTAL_Y}px` }}>
              {/* Floating information pill */}
              <div style={{ position: 'absolute', top: PANEL_TOP - 128 + pillFloat, left: 0, right: 0, display: 'flex', justifyContent: 'center' }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 16,
                    padding: '16px 30px 16px 16px',
                    borderRadius: 999,
                    background: c.white,
                    border: `2px solid ${alpha(c.darkTeal, 0.18)}`,
                    boxShadow: `0 16px 34px ${alpha(c.deepOcean, 0.14)}`,
                    transform: `translateY(${(1 - pillS) * 40}px) scale(${0.7 + 0.3 * pillS})`,
                    opacity: Math.min(1, pillS * 3),
                    fontWeight: 700,
                    fontSize: 30,
                    color: c.darkTeal,
                    whiteSpace: 'nowrap',
                  }}
                >
                  <Checkmark size={44} draw={pillCheck} color={c.white} fill={c.primaryTeal} />
                  <span style={{ fontWeight: 900, letterSpacing: 2, fontSize: 24 }}>{props.brand.brandName}</span>
                  <span style={{ width: 2, height: 26, background: alpha(c.darkTeal, 0.2) }} />
                  {fill(props.pill)}
                </div>
              </div>
              <div style={{ position: 'absolute', top: PANEL_TOP, left: CX - PANEL_W / 2 }}>
                <CheckoutPanel
                  frame={frame}
                  colors={c}
                  currency={props.currency}
                  products={props.products}
                  breakdown={breakdown}
                  notification={fill(props.notification)}
                  discountLabel={fill(props.discountLabel)}
                  savingsText={fill(props.savingsBadge)}
                  beats={B.panel}
                />
              </div>
            </AbsoluteFill>
          </MotionBlur>
        </CameraZoom>
      )}

      {/* SCENE 1–2 — Hook */}
      {frame < B.push + 34 && (
        <CameraZoom scale={hookScale} focus={{ x: CX, y: 930 }} blur={hookBlur}>
          <AbsoluteFill style={{ opacity: hookOpacity, alignItems: 'center', transform: `translateY(${-14 * hookDrift}px)` }}>
            <div style={{ position: 'absolute', top: 440, width: '100%' }}>
              <MaskedLine start={B.headline} split="words" stagger={4} duration={20} style={styled({ color: c.darkTeal, fontWeight: 900, fontSize: 92, letterSpacing: -2 }, tsHook)}>
                {props.hook.headline}
              </MaskedLine>
            </div>
            <div style={{ position: 'absolute', top: 930, left: 0, right: 0, display: 'flex', justifyContent: 'center' }}>
              <MotionBlur vy={pctV * 0.4} shutter={0.3}>
                <div style={{ transform: `translateY(-50%) scale(${0.25 + 0.75 * pctSpring}) rotate(${(1 - pctSpring) * -5}deg)`, opacity: Math.min(1, pctSpring * 4) }}>
                  <GradientText
                    gradient={tealGradient}
                    depthColor={c.deepOcean}
                    depth={Math.round(pctSize * 0.03)}
                    sheen={progress(frame, B.percent + 20, B.percent + 70, EASE.inOutSoft)}
                    style={{ fontSize: pctSize, fontWeight: 900, letterSpacing: -pctSize * 0.04 }}
                  >
                    {pct}
                  </GradientText>
                </div>
              </MotionBlur>
            </div>
            <div style={{ position: 'absolute', top: 1170, width: '100%' }}>
              <MaskedLine start={B.off} split="chars" stagger={3} duration={18} style={styled({ color: c.ink, fontWeight: 900, fontSize: 168, letterSpacing: 26 }, tsOff)}>
                {props.hook.off}
              </MaskedLine>
            </div>
          </AbsoluteFill>
        </CameraZoom>
      )}

      {/* SCENE 5 — Kinetic typography */}
      {frame >= B.line1 - 2 && frame < B.kineticOut + 18 && (
        <MotionBlur vy={kOutV} shutter={0.4} style={{ position: 'absolute', inset: 0 }}>
          <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', transform: `translateY(${-700 * kOut}px) scale(${1 - 0.1 * kOut})`, opacity: 1 - progress(frame, B.kineticOut + 6, B.kineticOut + 16, EASE.linear) }}>
            <div style={{ position: 'relative', marginTop: -40 }}>
              <KineticTypography
                start={B.line1}
                line2Delay={B.line2 - B.line1}
                line1={<span style={styled({ color: c.ink, fontWeight: 900, fontSize: l1Size, letterSpacing: -l1Size * 0.02, lineHeight: 1, whiteSpace: 'nowrap' }, tsL1)}>{line1}</span>}
                line2={
                  <GradientText gradient={tealGradient} depthColor={c.deepOcean} depth={Math.round(l2Size * 0.03)} sheen={progress(frame, B.line2 + 18, B.line2 + 60, EASE.inOutSoft)} style={{ fontSize: l2Size, fontWeight: 900, letterSpacing: -l2Size * 0.03 }}>
                    {line2}
                  </GradientText>
                }
                gap={8}
              />
              {/* Shopping bag, upper right of the type block */}
              <div
                style={{
                  position: 'absolute',
                  right: -30,
                  top: -190,
                  transform: `translateY(${bagFloat + (1 - bagS) * 60}px) scale(${bagS}) rotate(${(1 - bagS) * 25 + bagSwing * 0.25}deg)`,
                  opacity: Math.min(1, bagS * 3),
                  filter: `drop-shadow(0 18px 24px ${alpha(c.deepOcean, 0.22)})`,
                }}
              >
                <ShoppingBagIcon size={150} body={c.primaryTeal} bodyDark={c.darkTeal} handle={c.deepOcean} mark={c.white} handleSwing={bagSwing} />
              </div>
            </div>
          </AbsoluteFill>
        </MotionBlur>
      )}

      {/* SCENE 6 — Brand outro */}
      {frame >= B.logo - 2 && (
        <AbsoluteFill style={{ alignItems: 'center' }}>
          <div style={{ position: 'absolute', top: 560 }}>
            <LogoReveal brand={props.brand} color={c.darkTeal} start={B.logo} size={170} onDark={false} layout="stacked" drift={0.03} driftFrames={150} />
          </div>
          <div style={{ position: 'absolute', top: 1010, width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            {fill(props.outro.headline)
              .split('\n')
              .map((ln, i) => (
                <MaskedLine key={i} start={B.headline2 + i * 5} duration={22} split="words" stagger={3} style={styled({ color: c.ink, fontWeight: 900, fontSize: 74, letterSpacing: -1.6, lineHeight: 1.08 }, tsOutro)}>
                  {ln}
                </MaskedLine>
              ))}
            <div style={{ width: 110, height: 5, borderRadius: 3, background: c.primaryTeal, margin: '30px 0 26px', transform: `scaleX(${progress(frame, B.supporting - 6, B.supporting + 14, EASE.out)})` }} />
            <div style={styled({ opacity: progress(frame, B.supporting, B.supporting + 16, EASE.linear), transform: `translateY(${(1 - progress(frame, B.supporting, B.supporting + 22, EASE.out)) * 18}px)`, color: c.darkTeal, fontWeight: 600, fontSize: 38 }, tsSup)}>
              {renderRichText(fill(props.outro.supporting), { star: tsSup.highlight ?? c.primaryTeal, underscore: c.primaryTeal })}
            </div>
          </div>
          {/* Space for required disclosures */}
          <div
            style={{
              position: 'absolute',
              top: 1378,
              width: 800,
              textAlign: 'center',
              color: alpha(c.ink, 0.5),
              fontWeight: 400,
              fontSize: 23,
              lineHeight: 1.4,
              opacity: progress(frame, B.disclosure, B.disclosure + 20, EASE.linear),
            }}
          >
            {fill(props.outro.disclosure)}
          </div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};

/** Very light paper/grain texture (static, deterministic SVG noise). */
const PaperTexture: React.FC = () => (
  <AbsoluteFill style={{ opacity: 0.05, mixBlendMode: 'multiply', pointerEvents: 'none' }}>
    <svg width="100%" height="100%">
      <filter id="zx-grain">
        <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="7" stitchTiles="stitch" />
        <feColorMatrix type="saturate" values="0" />
      </filter>
      <rect width="100%" height="100%" filter="url(#zx-grain)" />
    </svg>
  </AbsoluteFill>
);

