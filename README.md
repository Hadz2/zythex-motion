# Zythex Motion

Motion-graphics production project for **Zythex Labs**: two vertical (9:16) advertisements built with
**Remotion + React + TypeScript**, plus a mobile-first preview dashboard (Remotion Player) you can deploy to Vercel.

This is a standalone project. It does not touch the Zythex Labs production website.

| # | Composition | Length | Frames @ 60 fps |
|---|-------------|--------|-----------------|
| 01 | `TheVault` — promotional card carousel → featured offer | 11.00 s | 660 |
| 02 | `Checkout` — new-customer offer → animated checkout → brand outro | 10.00 s | 600 |

Output: 1080 × 1920, 60 fps, H.264 (16 Mbps, High profile, yuv420p) + AAC 320 kbps. No watermarks or borders.

> **All copy, prices and offer terms are demonstration placeholders.** Replace them with approved
> promotional details before publishing (see *Editing content*). The ads make no claims about testing,
> purity, shipping, benefits, reviews or certifications, and the carousel shows a featured offer.
> It does not tell the viewer they have won anything.

---

## Quick start

```bash
npm install          # also downloads the Switzer font from Fontshare (postinstall)
npm run dev          # preview dashboard → http://localhost:5173 (open on your phone via the LAN URL)
npm run studio       # Remotion Studio (desktop timeline editor)
npm run render       # renders both MP4s to public/renders/
```

Other scripts:

| Script | What it does |
|--------|--------------|
| `npm run render:vault` / `render:checkout` | Render one advertisement |
| `npm run stills` | Render QA frames from every scene to `out/stills/` |
| `npm run sounds` | Regenerate all sound effects (deterministic) |
| `npm test` | Pricing assertions + carousel physics report |
| `npm run typecheck` / `npm run build` | TypeScript check / production build of the dashboard |

Render with edited content: export props from the dashboard (Edit → **Export props JSON**), then
`npx remotion render src/index.ts Checkout out.mp4 --props=Checkout.props.json`.

---

## Rendering from your phone (GitHub Actions)

1. Open the repository on GitHub → **Actions** → **Render videos** → **Run workflow**.
2. Optional: paste the props JSON exported from the dashboard into the input fields.
   Leave them empty to render the defaults.
3. Optional: tick **commit_renders** to commit the MP4s into `public/renders/`. The deployed dashboard's
   **Download MP4** button then works.
4. When the run finishes (~5–8 min), download **zythex-motion-renders** from the run's *Artifacts* section.

The workflow also runs on pushes to `main` that change `src/`. `ci.yml` runs tests and the build on other branches.

## Deploying the preview to Vercel

1. vercel.com → **Add New… → Project** → import this repository.
2. Vercel reads `vercel.json`: framework Vite, `npm ci`, `npm run build`, output `dist/`. You don't need to change anything.
3. Deploy. The dashboard is a static site. MP4s in `public/renders/` are served for download.

---

## Preview dashboard ("ZYTHEX MOTION")

Mobile-first and sized to fit an iPhone screen with all controls visible:

* Ad selector: **01 — The Vault**, **02 — Checkout**
* Play/pause (or tap the video), restart, frame-by-frame stepping (← / → keys on desktop, Shift = 10 frames)
* Scrubbable timeline with time and frame read-out
* Mute/unmute, playback speed (0.25×–2×), fullscreen (on iPhone, immersive full-window mode instead)
* **Safe zones** overlay: shows the TikTok/Reels UI areas. It is outside the composition and never rendered.
* **Download MP4** when a render is deployed in `public/renders/`
* **Edit drawer** with live updates: headlines, percentages, prices, card text, banners, disclosures, brand
  colours, logo upload, audio levels. Edits are saved in the browser (localStorage).

All dashboard controls sit outside the `<Player>`, so they can never appear in exported videos.

---

## Project structure

```
src/
  index.ts / Root.tsx          Remotion entry + composition registration
  compositions/
    registry.ts                ← single list of ads used by BOTH renderer and dashboard
    TheVault.tsx  Checkout.tsx
  config/                      ← centralised, editable settings
    brand.ts                   colours, fonts, logo
    video.ts                   1080×1920 @ 60fps, safe zones
    audio.ts                   sound library + default mix
    vault.ts                   Ad 01 copy, card list, scene timing, carousel physics
    checkout.ts                Ad 02 copy, products (integer cents), scene timing
  animations/
    easings.ts                 custom cubic-bezier curves
    motion.ts                  progress/tween/spring/stagger helpers
    carousel.ts                deterministic inertia model + tick timing
    vaultChoreography.ts       shared beat sheets (visuals AND audio read these)
    checkoutChoreography.ts
  components/                  reusable motion components (see below)
  audio/                       frame-accurate sound maps per ad
  preview/                     dashboard (App, EditorDrawer, styles)
  utils/                       pricing (cents), fonts, colour, text fitting, rich text
public/
  fonts/   (downloaded, git-ignored)   logos/   images/   sounds/   renders/
scripts/
  generate-sounds.mjs  fetch-fonts.mjs  render-stills.mjs  verify-pricing.ts  inspect-carousel.ts
```

### Motion design engine (`src/components`)

`KineticTypography` (+ `MaskedLine`), `MotionBlurTransition` (+ velocity-driven `MotionBlur`), `SpringEntrance`,
`PromotionalCarousel`, `PromotionalCard`, `CenterIndicator`, `RadialBurst` (+ `LightRing`), `AnimatedCounter`,
`PriceTransition`, `CheckoutPanel`, `SavingsBadge`, `LogoReveal`, `CameraZoom`, `InformationBanner`, `AudioManager`,
plus `GradientText`, `Logo`, `PouchSilhouette`, `ShoppingBagIcon`, `Checkmark`.

All animation is computed from `useCurrentFrame()` with `interpolate()`, `spring()` and custom bezier curves.
There are no CSS transitions or timers in the compositions, so every frame renders the same in the Player and in the MP4.

### How the carousel physics works

`animations/carousel.ts` builds the strip's position from four phases joined without velocity jumps:
anticipation wind-back → ease-in launch (`A·pᵐ`) → inertial coast-down (`D·(1−(1−p)ⁿ)`) → zero-velocity damped
settle from an 8 px overshoot. `A` and `D` are solved from the configured distance, so the featured card lands
exactly on the indicator whatever the tuning. Motion blur is proportional to the live velocity.
Tick sounds come from the same function: each tick plays on the frame where a card gap crosses the indicator.

### Pricing

Prices are integer cents. Discount = `floor((subtotal × pct + 50) / 100)` (half-up, integer-only):
$39.95 + $59.95 = **$99.90** − 25 % (**$24.98**) = **$74.92**. Copy can use `{pct} {subtotal} {savings} {total}`
tokens, so the copy always matches the numbers. Run `npm test` to check this.

---

## Editing content / creating variations

* **Copy & prices:** `src/config/vault.ts`, `src/config/checkout.ts` (or use the dashboard drawer).
  `*word*` highlights in gold, `_word_` in aqua.
* **Timing:** each config has a `*_TIMING` block in seconds→frames; choreography files offset from those.
* **New variation:** add an entry to `src/compositions/registry.ts` with different `defaultProps`
  (for example `{...DEFAULT_CHECKOUT, discountPercent: 15}`). It shows up in Studio, in the renderer and in the dashboard.
* **Logo:** put the file in `public/logos/` and set `logoSrc` in `config/brand.ts`, or upload it in the dashboard.
* **Product imagery:** `PouchSilhouette` and `ProductThumb` are vector placeholders. Swap in renders from `public/images/`.

## Sound design

Every sound is synthesised by `scripts/generate-sounds.mjs` (oscillators, filtered noise and envelopes, with a
seeded random generator, so the output is byte-identical every run). No samples, no third-party audio, no licensing issues.
The sounds include ratchet ticks (3 variations + lock), whooshes, a bass impact with harmonics so it is audible on
phone speakers, pops, a two-note confirmation chime, a card-select sound, a riser, the branded outro sting, and two
120 BPM background rhythm beds (one beat = 30 frames, aligned to the scene timing).
Levels are balanced for phones: effects sit on top and the background bed sits under them. Adjust the levels in `config/audio.ts` or in the dashboard.
If you change scene timing a lot, update the section times in `bedVault()` / `bedCheckout()` and run `npm run sounds`.

## Fonts & licences

* **Switzer** (Indian Type Foundry, ITF Free Font License): free for commercial use, but the licence forbids
  redistributing the font files through repositories. `scripts/fetch-fonts.mjs` downloads them from Fontshare at
  install time, and `public/fonts/*.woff2` is git-ignored. If the download fails, the fallback is Inter or the system sans-serif.
* **Remotion** is free for individuals and companies of up to 3 people. Larger companies need a
  [company licence](https://remotion.dev/license).

## Safe zones

Key content stays inside x 72–930, y 220–1500 (the shared TikTok/Reels-safe area, set in `config/video.ts`).
Turn on the **Safe zones** overlay in the dashboard to check.
