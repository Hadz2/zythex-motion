# Zythex Motion

Motion-graphics production project for **Zythex Labs**. It contains three vertical (9:16) advertisements built with
**Remotion + React + TypeScript** and **Zythex Motion Studio**, a mobile-first editor you can use from an iPhone.

This is a standalone project. It does not touch the Zythex Labs website or its live promotion configuration.

| # | Composition | Length | Frames @ 60 fps |
|---|-------------|--------|-----------------|
| 01 | `TheVault`: promotional card carousel → featured offer | 11.00 s | 660 |
| 01B | `TheVaultLaunch`: The Vault with the Launch Case offers (variation, same design) | 11.00 s | 660 |
| 01C | `TheVaultResearch`: The Vault with neutral research-store copy (variation, same design) | 11.00 s | 660 |
| 02 | `Checkout`: new-customer offer → animated checkout → brand outro | 10.00 s | 600 |
| 03 | `LaunchCase`: "The Launch Case" case opening → nine rewards → top reward | 15.00 s | 900 |

Masters are 1080 × 1920 at 60 fps, H.264 (High, yuv420p) with AAC 320 kbps audio. There are no watermarks.

> **03 — The Launch Case is a DRAFT.** The ad says *every case includes BOGO* and shows reward 9 as
> **BOGO + $800 Store Credit**. On 2026-12-16 the live website listed reward 9 as **$800 Store Credit** (no BOGO).
> The studio flags this mismatch and shows a DRAFT banner until you set **Export → Promotion & terms → Promotion
> status** to *Approved*. Do that only after the live reward configuration and the official terms match the ad.
> The ad never says the viewer has won anything. The top reward is shown as *possible, not guaranteed*.
> No probabilities, eligibility rules, entry methods or deadlines were invented: those fields are empty for you to fill in.

---

## Quick start

```bash
npm install          # also downloads the Switzer font from Fontshare (postinstall)
npm run dev          # Motion Studio → http://localhost:5173 (on your phone, open the LAN URL)
npm run studio       # Remotion Studio (desktop timeline)
npm run render       # renders the three default MP4s to public/renders/
```

| Script | What it does |
|--------|--------------|
| `npm run render:vault` / `render:vault-launch` / `render:vault-research` / `render:checkout` / `render:launch` | Render one advertisement |
| `npm run build` | Typecheck + production build of Motion Studio |
| `npm test` | Pricing assertions + carousel physics report |
| `npm run test:e2e` | Browser test of the studio at iPhone size (run `npm run build && npm run preview` first) |
| `npm run regression` | Render reference stills of the originals (compare against a baseline) |
| `npx tsx scripts/studio-regression.ts out/x` | Check that the Studio engine renders the untouched originals pixel-identically |
| `npm run sounds` | Regenerate every sound effect (deterministic) |

---

## Motion Studio (the editor)

Open the deployed site, or `npm run dev`, on your iPhone. Add it to your Home Screen (Share → *Add to Home Screen*)
to use it full-screen.

**Library.** The three advertisements are **protected originals**. You can edit them and reset them, but you can't
delete them. Tap **Duplicate** to make a variation, which appears under *My projects*.

**Preview and timeline.** Play/pause (or tap the video), frame stepping, previous/next scene, scene markers on the
scrubber, speeds 0.25 / 0.5 / 0.75 / 1 / 1.5 / 2×, mute, safe-zone overlay and full screen. The preview-quality
selector (*Perf. / Balanced / Full*) only lightens effects in the preview (blur, grain, glows). Exports always
render at full quality.

**EDIT AD** opens the editor under the preview, so every change shows live:

| Tab | What you can change |
|-----|---------------------|
| **Text** | Every headline, line, card and disclosure, grouped by scene (*View* jumps the preview there). Character counters. **Style** per text: size, weight, colour, highlight colour, alignment, letter spacing, line height, X/Y position, shadow. Copy auto-fits its line. `_word_` = aqua highlight, `*word*` = gold. Reward list: order, title, rarity, artwork, includes-BOGO. |
| **Assets** | Logos, case layers, reward card art, colours. **Upload from iPhone** (Photos/Files; PNG, JPG, WebP, SVG or GIF up to 25 MB) or pick from the shared library. **Brand presets** save the logo and colours for reuse. |
| **Scenes** | Thumbnail per scene, duration slider, speed presets, enable/disable, per-scene sound, move up/down, duplicate, delete duplicates, reset. Later scenes and their sounds re-time automatically. |
| **Motion** | Low / Medium (designed) / High presets, and per-slider control: motion blur, spring snappiness, bounce, case opening speed, shadows, glow, background movement, text entrance speed, floating movement (each ad shows the ones it uses). |
| **Audio** | Master / music / effects volume, music on/off, mute all. Per track: volume, mute, timing offset, **replace with your own MP3/WAV/M4A/AAC**. Per-scene mute. |
| **Project** | Rename, duplicate, reset to original, delete (not originals), **versions** (save/restore), project presets, **export/import** a `.zythex.json` file that includes your uploads (use it to move a project to another device). |
| **Export** | **EXPORT VIDEO**: 720p / 1080p, 30 / 60 fps, Standard / High / Maximum, MP4 (H.264 + AAC). **Promotion & terms** (status, BOGO claim, official rules, eligibility, entry method, prize disclosure, restrictions). Promotion checks. Previous exports. |

**Undo / redo** sits in the top bar (⌘Z / ⇧⌘Z on desktop). Everything **autosaves**.

### Storage

Projects, versions, presets and uploads are stored in the browser's **IndexedDB**, with uploads kept as real
files (Blobs), not temporary object URLs. The app asks the browser for persistent storage. Data stays on the
device and browser that made it. To move a project, use **Project → Export project file** and **Import project
file** (AirDrop, Files or iCloud Drive work). There is no shared cloud database (see *What still needs setup*).

### Exporting video (server-side rendering on GitHub Actions)

EXPORT VIDEO renders on **your GitHub Actions**, with the same `Studio` composition the preview uses. Nothing
renders on the phone. The flow:

1. The studio uploads the project (and any uploaded files it uses) to the `render-jobs` branch.
2. It starts the `render-job.yml` workflow.
3. It polls until the render finishes and downloads the MP4. On iPhone, tap **Save / share** → *Save Video*.

Bitrates: Standard 8, High 16, Maximum 28 Mbps at 1080p60 (lower for 720p or 30 fps). Audio is AAC 320 kbps,
peak-limited to −1 dBFS. Export is disabled while a promotion check reports a blocking error.

**One-time setup** (needs to be done by you):

1. Merge this branch into `main`. GitHub can only start a workflow that exists on the default branch.
2. GitHub → Settings → Developer settings → **Fine-grained tokens** → *Generate new token*:
   * Repository access: **Only select repositories → hadz2/zythex-motion**.
   * Permissions: **Contents: Read and write** and **Actions: Read and write**. Nothing else.
3. In the studio: **Export → Setup**, paste the token, then tap **Save & test**.

The token is stored only in that browser's IndexedDB. It is never in the code, the build or the repository.
Anyone with the token can push to the repository, so keep it on your own devices and revoke it if a device is lost.

> ⚠️ **This repository is public.** Render jobs, including the copy and any images or audio you upload for an
> export, are committed to the `render-jobs` branch, along with the rendered MP4s, so anyone can see them.
> Make the repository **private** (Settings → General → Danger zone) before you export unreleased promotions.
> The studio shows this warning while the repository is public.

### Protecting the dashboard (Vercel)

`middleware.ts` puts HTTP Basic Auth in front of the whole site: editor, renders and assets.
In Vercel → Project → Settings → **Environment Variables**, set:

* `DASHBOARD_PASSWORD` (required; until it is set, the deployment answers *503 locked*, so it is never accidentally public)
* `DASHBOARD_USER` (optional; default `zythex`)

Then redeploy. Rendering needs no server endpoint: it is triggered with your own GitHub token, so there is no
unrestricted render URL to protect.

---

## Deploying to Vercel

1. vercel.com → **Add New… → Project** → import this repository.
2. `vercel.json` already sets framework Vite, `npm ci`, `npm run build` and output `dist/`.
3. Add `DASHBOARD_PASSWORD` (above), then deploy.

## Rendering the default ads from GitHub (no editor)

GitHub → **Actions** → **Render videos** → **Run workflow**. Optional: paste a props JSON (the `props` object of
an exported project file) for each ad. The run's artifact **zythex-motion-renders** contains the three MP4s.

---

## The Launch Case: how it is built

Seven scenes: hook → gold BOGO reveal → anticipation → case opening → nine reward cards → top reward → brand outro.

* **Real assets only.** The official logo SVGs, case photos, reward cards, pouch and vials come from
  zythexlabs.com (`public/brand/`). Nothing was redrawn or regenerated.
* **Case opening.** `scripts/make-case-layers.py` splits the official open-case photo into separate layers: body,
  lid interior, lid outer face and both latches. The latch areas are filled in so the latches can move.
  `CaseModel.tsx` then animates the lid as a 3D hinged panel. Each face is mapped onto its projected quad with a
  homography (CSS `matrix3d`), and lid and body move independently: latches flip and click, the lid swings with
  momentum and settles, light spills out, and the cards rise from the tray. The image is never stretched or rotated flat.
* **Reward 9.** `public/brand/rewards/09-bogo-credit-800.webp` is an edited **copy** of the official $800 card
  with BOGO added (`scripts/make-card-09.py`). The original `09-credit-800.webp` is unchanged.
* **Checks.** `src/config/promotions.ts` validates the reward list. An ad that claims *every case includes BOGO*
  while any reward lacks BOGO is a blocking error, and exports are disabled. It also warns when a reward differs
  from the live-site snapshot (`LIVE_SITE_SNAPSHOT` in `src/config/rewards.ts`), when the official rules, prize
  disclosure or terms are empty, and while the promotion is in draft.
* **Sound.** Eleven independent tracks: music, whooshes, bass hits, riser, latch unlock, lid opening, card swishes,
  shimmer, reward reveal, word pops and logo sting. All are synthesised by `scripts/generate-sounds.mjs`
  (original, no samples). The default mix peaks at −2.2 dBFS (−17 LUFS).

## 01B: The Vault · Launch Offers

A copy-only variation of The Vault (`src/config/vaultLaunch.ts`, registered in `src/engine/variations.ts`). The
design, motion, timing and sound are identical. The cards show the Launch Case rewards, coloured by rarity
(Common silver, Uncommon emerald, Rare blue, Epic purple, Legendary gold). The carousel lands on **BOGO, included
in every case**, not on the top reward, so the ad never suggests the viewer has won it. The top reward
(BOGO + $800 store credit) is mentioned only as *not guaranteed*. Like 03, it claims every case includes BOGO,
so keep it in draft until the live site matches. It appears in the studio as its own protected original:
**Reset** restores this copy, not The Vault's.

## 01C: The Vault · Research

A copy-only variation (`src/config/vaultResearch.ts`). It has no rarity tiers, chance mechanics, compound names
or water. The cards read BOGO, Lab reports, RUO only and In vitro research. The panel reads *BOGO on your order*
over *For in-vitro laboratory research only.*, and the banners and outro point to the lab reports at
zythexlabs.com (the site's `#certificates` section). The bass hit and pops are muted with the per-track mix, and
the ticks are softer. **Confirm before publishing** that "BOGO on your order" is a live store-wide offer.

## Missing or incomplete assets

These items couldn't be found as source files. Upload replacements in **Assets** if you have them.

* **The case exists only as product photos** (open and closed). There is no 3D model or layered design file.
  The lid's outer face is rectified from the closed-case photo, so its perspective is approximate.
  Upload a straight-on lid photo or artwork as *Case lid outer face* for a sharper result.
* **Reward cards** exist only as flat webp images on the website, not as design files. Reward 9 (BOGO + $800) is
  an edited copy, so check it against your design system before publishing.
* **01 The Vault / 02 Checkout product art** still use the existing vector placeholders (pouch silhouette and
  checkout product thumbnails). They are unchanged, as instructed. The real pouch and vial photos are in
  `public/brand/` if you want them used.
* **Official promotional terms, rules, eligibility, entry method and prize disclosure**: not provided.
  Fill them in under Export → Promotion & terms.

## What still needs setup

| Item | Status |
|------|--------|
| Exports | Needs the workflow merged to `main` and a fine-grained token (above). The render script was tested locally; the phone → GitHub → MP4 round trip has not been run yet. |
| Dashboard password | Needs `DASHBOARD_PASSWORD` on Vercel. |
| Private repository | Recommended before exporting unreleased promotions. |
| Cross-device sync | Not included. This needs a hosted database or storage with authentication (for example Supabase or Vercel Blob plus auth). Until then, use project files to move projects between devices. |

---

## Project structure

```
src/
  Root.tsx                     composition registration (TheVault, Checkout, LaunchCase, Studio)
  compositions/                the three ads (+ registry.ts)
    LaunchCase/                scenes, case model + geometry, config
  engine/
    templates.ts               editing schema for every ad (fields, scenes, tracks, motion keys)
    document.ts                project document + time-remapped timeline
    Studio.tsx                 one composition that renders any project (preview AND export)
    tuning.tsx quality.tsx textStyle.tsx
  editor/                      Motion Studio (library, stage, panels, IndexedDB, GitHub export)
  config/                      brand, video, audio, rewards, promotions, per-ad copy
  animations/ components/ audio/ utils/
middleware.ts                  Vercel Basic Auth
scripts/render-job.ts          server-side render of a studio project (used by render-job.yml)
tests/studio.e2e.cjs           iPhone-viewport browser test of the studio
```

The original ads are unchanged in timing, motion and sound. The engine refactor was checked to render them
pixel-identically, and the Studio composition renders the untouched originals pixel-identically too.
The one intentional visual change: the official Zythex Labs wordmark replaces the placeholder mark in 01 and 02.

### Pricing (02 Checkout)

Prices are integer cents. Discount = `floor((subtotal × pct + 50) / 100)` (half-up, integer-only).
Copy can use `{pct} {subtotal} {savings} {total}` tokens, so the copy always matches the numbers. `npm test` checks this.

### Carousel physics (01 The Vault)

`animations/carousel.ts` builds the strip's position from four phases joined without velocity jumps:
anticipation → ease-in launch → inertial coast-down → damped settle. The featured card always lands exactly on
the indicator. Tick sounds play on the exact frames where a card crosses the indicator.

## Sound design, fonts and licences

* Every sound is synthesised by `scripts/generate-sounds.mjs` (seeded and byte-identical every run).
  There are no samples, third-party audio or licensing issues. Replacement audio you upload is your responsibility to license.
* **Switzer** (ITF Free Font License) is downloaded at install and is not committed.
  **Plus Jakarta Sans** (SIL OFL) is committed in `public/fonts/`.
* **Remotion** is free for individuals and companies of up to 3 people. Larger companies need a
  [company licence](https://remotion.dev/license).

## Safe zones

Key content stays inside x 72–930, y 220–1500 (the TikTok/Reels-safe area in `config/video.ts`). Turn on the
safe-zone overlay in the preview to check.
