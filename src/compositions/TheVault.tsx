import React, { useMemo } from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { fontStack } from '../config/brand';
import { CAROUSEL, VAULT_TIMING as T, type VaultProps } from '../config/vault';
import { VIDEO } from '../config/video';
import { EASE } from '../animations/easings';
import { clamp01, progress, springAt, SPRINGS, tween } from '../animations/motion';
import { carouselFromTuning } from '../animations/carousel';
import { useTuning } from '../engine/tuning';
import { Offset, styled, useTextStyle } from '../engine/textStyle';
import { vaultSoundEvents } from '../audio/vaultAudio';
import { bannerSchedule, VAULT_BEATS } from '../animations/vaultChoreography';
import { useBrandFonts } from '../utils/fonts';
import { alpha } from '../utils/color';
import { renderRichText } from '../utils/richText';
import { AudioManager } from '../components/AudioManager';
import { CameraZoom } from '../components/CameraZoom';
import { CenterIndicator } from '../components/CenterIndicator';
import { InformationBanner } from '../components/InformationBanner';
import { MaskedLine } from '../components/KineticTypography';
import { Logo } from '../components/Logo';
import { MotionBlur } from '../components/MotionBlurTransition';
import { PouchSilhouette } from '../components/PouchSilhouette';
import { PromotionalCard } from '../components/PromotionalCard';
import { cardDepth, PromotionalCarousel } from '../components/PromotionalCarousel';
import { LightRing, RadialBurst } from '../components/RadialBurst';

const W = VIDEO.width;
const CX = W / 2;

const R = VAULT_BEATS;

// Promotional panel geometry
const PANEL = { width: 880, height: 820, centerY: 900, radius: 44, header: 132 };
const BANNER_Y = PANEL.centerY + PANEL.height / 2 + 64;

export const TheVault: React.FC<VaultProps & { __externalAudio?: boolean }> = (props) => {
  useBrandFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const c = props.brand.colors;
  const model = carouselFromTuning(useTuning());
  const events = useMemo(() => vaultSoundEvents(props.banners, model), [props.banners, model]);
  const tsKicker = useTextStyle('kicker');
  const tsBanner = useTextStyle('banners');
  const tsTagline = useTextStyle('outroTagline');

  // ── Camera: slow push-in through the whole spot, a nudge on impact, pull back for outro
  const camScale =
    1 + 0.035 * progress(frame, 0, T.decel.end, EASE.outSoft) + 0.025 * progress(frame, R.lift, R.morph + 40, EASE.out) - 0.06 * progress(frame, T.outro.start, T.outro.start + 50, EASE.inOut);
  const shake = frame >= R.impact && frame < R.impact + 14 ? Math.sin((frame - R.impact) * 2.1) * 5 * Math.exp(-(frame - R.impact) / 4) : 0;

  // ── Carousel physics
  const x = model.x(frame);
  const v = model.velocity(frame);
  const stripIn = springAt(frame, T.stripIn.start, fps, SPRINGS.heavy);
  const stripOpacity = progress(frame, T.stripIn.start, T.stripIn.start + 14, EASE.linear);

  // ── Reveal
  const revealing = frame >= R.dip;
  const dimOthers = 0.6 * progress(frame, R.dip, R.morph, EASE.out);
  const spread = 70 * progress(frame, R.lift, R.morph + 10, EASE.out) + 260 * progress(frame, R.morph, R.morph + 30, EASE.in);
  const othersOpacity = 1 - progress(frame, R.morph + 6, R.morph + 30, EASE.inOutSoft);
  const indicatorVis = stripIn * (1 - progress(frame, R.dip, R.dip + 14, EASE.in));
  const lockPulse = frame >= T.settle.start ? Math.exp(-(frame - T.settle.start) / 5) * (frame < T.settle.start + 30 ? 1 : 0) : 0;
  const burst = progress(frame, R.impact - 6, R.morph + 40, EASE.outSoft) * (1 - progress(frame, T.outro.start + 4, T.outro.start + 44, EASE.inOutSoft));

  // ── Morph: featured card grows into the promotional panel
  const morph = springAt(frame, R.morph, fps, SPRINGS.heavy);
  const d0 = cardDepth(0);
  const dip = frame < R.lift ? tween(frame, R.dip, R.lift, 0, 1, EASE.inOutSoft) : 1 - progress(frame, R.lift, R.lift + 10, EASE.out);
  const liftS = springAt(frame, R.lift, fps, SPRINGS.pop);
  const cardScale = (d0.scale + (1 - d0.scale) * morph) * (1 - 0.035 * dip) * (1 + 0.14 * liftS * (1 - morph));
  const mw = CAROUSEL.cardWidth + (PANEL.width - CAROUSEL.cardWidth) * morph;
  const mh = CAROUSEL.cardHeight + (PANEL.height - CAROUSEL.cardHeight) * morph;
  const mcy = CAROUSEL.centerY + (PANEL.centerY - CAROUSEL.centerY) * morph - 14 * liftS * (1 - morph);
  const cardContentOpacity = 1 - progress(frame, R.morph, R.morph + 10, EASE.linear);

  // ── Outro collapse
  const collapse = progress(frame, T.outro.start, T.outro.start + 26, EASE.inStrong);
  const panelScaleY = 1 - 0.96 * collapse;
  const panelScaleX = 1 - 0.18 * collapse;
  const panelOpacity = 1 - progress(frame, T.outro.start + 14, T.outro.start + 28, EASE.linear);

  // ── Logo: intro at top, travels to centre for the outro
  const logoIntro = progress(frame, 4, 34, EASE.out);
  const logoTravel = springAt(frame, T.outro.start + 18, fps, SPRINGS.heavy);
  const logoY = 330 + (930 - 330) * logoTravel;
  const logoScale = 0.62 + 0.38 * logoTravel + 0.03 * progress(frame, T.outro.start + 50, T.duration, EASE.outSoft);
  const logoDraw = progress(frame, 2, 30, EASE.inOutSoft);
  const kickerOut = progress(frame, R.dip, R.dip + 12, EASE.in);

  // ── Information banners
  const bannerItems = bannerSchedule(props.banners);

  // ── Background light
  const lightIn = progress(frame, 0, 40, EASE.outSoft);
  const pouchIn = progress(frame, 6, 50, EASE.out);
  const pouchFade = 1 - progress(frame, R.lift, R.morph + 20, EASE.inOutSoft);

  return (
    <AbsoluteFill style={{ backgroundColor: c.deepOcean, fontFamily: fontStack, overflow: 'hidden' }}>
      {!props.__externalAudio && <AudioManager events={events} mix={props.audio} />}

      {/* Ambient dimensional lighting */}
      <AbsoluteFill
        style={{
          background: `radial-gradient(60% 38% at 50% 50%, ${alpha(c.primaryTeal, 0.55 * lightIn)} 0%, ${alpha(c.darkTeal, 0.4 * lightIn)} 45%, transparent 100%)`,
        }}
      />
      <AbsoluteFill style={{ background: `radial-gradient(120% 60% at 50% 110%, ${alpha('#000000', 0.45)} 0%, transparent 60%)` }} />

      <CameraZoom scale={camScale} focus={{ x: CX, y: 960 }} pan={{ x: shake, y: shake * 0.4 }}>
        <RadialBurst frame={frame} intensity={burst} center={{ x: CX, y: PANEL.centerY }} rayColor={c.brightAqua} glowColor={c.primaryTeal} />

        {/* Branded pouch silhouette behind the strip */}
        <div
          style={{
            position: 'absolute',
            left: CX - 260,
            top: CAROUSEL.centerY - 380,
            transform: `translateY(${(1 - pouchIn) * 60 - progress(frame, 0, T.decel.end, EASE.linear) * 24}px) scale(${0.94 + 0.06 * pouchIn})`,
            opacity: pouchIn * pouchFade,
          }}
        >
          <PouchSilhouette width={520} base={c.darkTeal} light={alpha(c.primaryTeal, 0.85)} markColor={c.softMint} opacity={0.42} logoSrc={props.brand.logoSrc} />
        </div>

        {/* Kicker above the carousel */}
        <div style={{ position: 'absolute', left: 0, right: 0, top: CAROUSEL.centerY - CAROUSEL.cardHeight / 2 - 150, opacity: 1 - kickerOut }}>
          <MaskedLine start={T.stripIn.start + 4} split="words" stagger={3} style={styled({ color: c.softMint, fontWeight: 600, fontSize: 30, letterSpacing: 6, textTransform: 'uppercase' }, tsKicker)}>
            {props.kicker}
          </MaskedLine>
        </div>

        {/* Carousel */}
        {frame >= T.stripIn.start && frame < R.morph + 34 && (
          <div style={{ position: 'absolute', inset: 0, transform: `translateY(${(1 - stripIn) * 170}px) scale(${0.92 + 0.08 * stripIn})`, transformOrigin: `${CX}px ${CAROUSEL.centerY}px`, opacity: stripOpacity }}>
            <PromotionalCarousel
              x={x}
              velocity={v}
              cards={props.cards}
              featured={props.featured}
              colors={c}
              dimOthers={dimOthers}
              spread={spread}
              hideFeatured={revealing}
              othersOpacity={othersOpacity}
              model={model}
            />
          </div>
        )}

        <CenterIndicator x={CX} centerY={CAROUSEL.centerY} span={CAROUSEL.cardHeight + 70} visible={indicatorVis} pulse={lockPulse} />

        <LightRing frame={frame} start={R.impact} center={{ x: CX, y: CAROUSEL.centerY }} color={c.gold} maxRadius={820} />
        <LightRing frame={frame} start={R.impact + 6} duration={50} center={{ x: CX, y: CAROUSEL.centerY }} color={c.brightAqua} maxRadius={620} width={2} />

        {/* Featured card → promotional panel */}
        {revealing && panelOpacity > 0 && (
          <div
            style={{
              position: 'absolute',
              left: CX - mw / 2,
              top: mcy - mh / 2,
              width: mw,
              height: mh,
              transform: `scale(${cardScale * panelScaleX}, ${cardScale * panelScaleY})`,
              opacity: panelOpacity,
            }}
          >
            {/* Panel face (underneath) */}
            <PromoPanel props={props} frame={frame} visible={1 - cardContentOpacity} morph={morph} />
            {/* Card face on top, dissolving into the panel */}
            {cardContentOpacity > 0 && (
              <div style={{ position: 'absolute', inset: 0, opacity: cardContentOpacity }}>
                <PromotionalCard content={props.featured} colors={c} width={mw} height={mh} lift={liftS} radius={22 + 22 * morph} />
              </div>
            )}
          </div>
        )}

        {/* Rotating information banner */}
        {frame >= R.panelContent && (
          <div style={{ position: 'absolute', left: CX - 400, top: BANNER_Y, opacity: 1 - progress(frame, T.outro.start, T.outro.start + 16, EASE.linear), transform: `translateY(${collapse * 40}px)` }}>
            <Offset ts={tsBanner}><InformationBanner items={bannerItems} background={`linear-gradient(180deg, ${c.white} 0%, ${c.softMint} 100%)`} textColor={tsBanner.color ?? c.deepOcean} accent={tsBanner.highlight ?? c.primaryTeal} width={800} /></Offset>
          </div>
        )}
      </CameraZoom>

      {/* Logo (outside camera so it stays locked to the safe zone) */}
      <AbsoluteFill style={{ alignItems: 'center' }}>
        <div style={{ position: 'absolute', top: logoY, transform: `translateY(-50%) scale(${logoScale}) translateY(${(1 - logoIntro) * 30}px)`, opacity: logoIntro }}>
          <Logo brand={props.brand} color={c.white} size={150} onDark layout="horizontal" draw={logoDraw} wordReveal={progress(frame, 10, 40, EASE.out)} />
        </div>
        {props.outroTagline && (
          <div style={{ position: 'absolute', top: 1070 }}>
            <MaskedLine start={T.outro.start + 44} style={styled({ color: c.softMint, fontWeight: 500, fontSize: 34, letterSpacing: 3 }, tsTagline)}>
              {props.outroTagline}
            </MaskedLine>
          </div>
        )}
      </AbsoluteFill>

      {/* Outro light bloom behind the logo */}
      <AbsoluteFill style={{ pointerEvents: 'none' }}>
        <LightRing frame={frame} start={T.outro.start + 34} duration={60} center={{ x: CX, y: 930 }} color={c.brightAqua} maxRadius={700} width={2} />
      </AbsoluteFill>

      {/* Vignette for depth */}
      <AbsoluteFill style={{ background: 'radial-gradient(130% 75% at 50% 50%, transparent 55%, rgba(0,8,10,0.55) 100%)', pointerEvents: 'none' }} />
    </AbsoluteFill>
  );
};

/** Promotional panel face (header + headline + supporting). */
const PromoPanel: React.FC<{ props: VaultProps; frame: number; visible: number; morph: number }> = ({ props, frame, visible, morph }) => {
  const c = props.brand.colors;
  const tsHeader = useTextStyle('panel.header');
  const tsHead = useTextStyle('panel.headline');
  const tsSup = useTextStyle('panel.supporting');
  const start = R.panelContent;
  const headerIn = progress(frame, start - 10, start + 12, EASE.out);
  const sheen = progress(frame, start + 70, start + 120, EASE.inOutSoft);
  const float = Math.sin((frame - start) / 34) * 3 * clamp01((frame - start) / 30);
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        borderRadius: 22 + 22 * morph,
        overflow: 'hidden',
        background: `linear-gradient(170deg, ${c.darkTeal} 0%, ${c.deepOcean} 100%)`,
        boxShadow: `0 ${20 + 30 * morph}px ${40 + 50 * morph}px rgba(0,8,10,${0.4 + 0.15 * morph}), 0 10px 24px rgba(0,8,10,0.35), inset 0 0 0 2px ${alpha(c.gold, 0.9)}, inset 0 2px 0 rgba(255,255,255,0.2)`,
        transform: `translateY(${float}px)`,
      }}
    >
      <div style={{ position: 'absolute', inset: 0, opacity: visible }}>
      {/* Header */}
      <div
        style={{
          height: PANEL.header,
          background: `linear-gradient(180deg, #F3D48F 0%, ${c.gold} 60%, #C99A44 100%)`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 18,
          boxShadow: 'inset 0 -2px 0 rgba(0,0,0,0.12)',
          transform: `scaleY(${0.4 + 0.6 * headerIn})`,
          transformOrigin: 'top',
        }}
      >
        <span style={{ width: 16, height: 16, background: c.deepOcean, transform: `rotate(45deg) scale(${headerIn})` }} />
        <MaskedLine start={start - 4} split="chars" stagger={1} duration={18} style={styled({ color: c.deepOcean, fontWeight: 900, fontSize: 46, letterSpacing: 7, textTransform: 'uppercase' }, tsHeader)}>
          {props.panel.header}
        </MaskedLine>
        <span style={{ width: 16, height: 16, background: c.deepOcean, transform: `rotate(45deg) scale(${headerIn})` }} />
      </div>

      {/* Body */}
      <div style={{ position: 'absolute', top: PANEL.header, left: 0, right: 0, bottom: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '0 56px' }}>
        <div style={{ position: 'absolute', inset: 0, background: `radial-gradient(90% 60% at 50% 0%, ${alpha(c.brightAqua, 0.16)} 0%, transparent 70%)` }} />
        {props.panel.headline.map((line, i) => {
          const big = i === 0;
          return (
            <div key={i} style={{ position: 'relative', overflow: 'hidden', paddingBottom: big ? 6 : 2 }}>
              <HeadlineLine frame={frame} start={start - 3 + i * 5} big={big}>
                <span style={styled({ color: c.white, fontWeight: 900, fontSize: big ? 176 : 100, lineHeight: big ? 1.0 : 0.98, letterSpacing: big ? -6 : -2.5, whiteSpace: 'nowrap' }, tsHead)}>
                  {renderRichText(line, { star: tsHead.highlight ?? c.gold, underscore: c.brightAqua })}
                </span>
              </HeadlineLine>
            </div>
          );
        })}
        <div style={{ width: 120, height: 4, borderRadius: 2, background: c.gold, margin: '30px 0 26px', transform: `scaleX(${progress(frame, start + 22, start + 40, EASE.out)})` }} />
        <div style={styled({ opacity: progress(frame, start + 26, start + 42, EASE.linear), transform: `translateY(${(1 - progress(frame, start + 26, start + 46, EASE.out)) * 20}px)`, color: alpha(c.softMint, 0.88), fontWeight: 500, fontSize: 34, textAlign: 'center', lineHeight: 1.3 }, tsSup)}>
          {props.panel.supporting}
        </div>
      </div>

      </div>
      {/* Passing light sheen */}
      {sheen > 0 && sheen < 1 && (
        <div
          style={{
            position: 'absolute',
            top: -200,
            bottom: -200,
            width: 220,
            left: -300 + sheen * (PANEL.width + 600),
            transform: 'rotate(18deg)',
            background: 'linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.09) 50%, rgba(255,255,255,0) 100%)',
          }}
        />
      )}
    </div>
  );
};

const HeadlineLine: React.FC<{ frame: number; start: number; big: boolean; children: React.ReactNode }> = ({ frame, start, big, children }) => {
  const { fps } = useVideoConfig();
  const s = springAt(frame, start, fps, big ? SPRINGS.pop : SPRINGS.settle);
  const y = (1 - s) * 110;
  const vy = ((1 - springAt(frame + 0.5, start, fps, big ? SPRINGS.pop : SPRINGS.settle)) - (1 - springAt(frame - 0.5, start, fps, big ? SPRINGS.pop : SPRINGS.settle))) * 110;
  return (
    <MotionBlur vy={vy} shutter={0.35}>
      <div style={{ transform: `translateY(${y}%) scale(${big ? 0.85 + 0.15 * s : 1})`, opacity: frame >= start ? 1 : 0 }}>{children}</div>
    </MotionBlur>
  );
};
