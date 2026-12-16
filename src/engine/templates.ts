import type React from 'react';
import { ADS, type AdId } from '../compositions/registry';
import type { SoundEvent } from '../components/AudioManager';
import type { SoundId } from '../config/audio';
import type { TuningKey } from './tuning';
import { vaultSoundEvents } from '../audio/vaultAudio';
import { checkoutSoundEvents } from '../audio/checkoutAudio';
import { launchSoundEvents, LAUNCH_TRACKS } from '../audio/launchAudio';
import { VAULT_TIMING } from '../config/vault';
import { CHECKOUT_TIMING } from '../config/checkout';
import { LAUNCH_TIMING } from '../compositions/LaunchCase/config';
import { carouselFromTuning } from '../animations/carousel';
import { DEFAULT_TUNING } from './tuning';
import { validateLaunchPromotion, type ValidationIssue } from '../config/promotions';
import type { LaunchCaseProps } from '../compositions/LaunchCase/config';

/**
 * Reusable advertisement schema. Every editor panel (text, assets, scenes,
 * motion, audio) is generated from these definitions — a new ad only needs a
 * template entry, not new editor code.
 */
export type FieldType = 'text' | 'textarea' | 'lines' | 'number' | 'color' | 'image' | 'toggle' | 'select' | 'list' | 'group';

export type Field = {
  path: string;
  label: string;
  type: FieldType;
  /** Scene id the field belongs to (for grouping / thumbnails). */
  scene?: string;
  /** TextStyle key that styles this copy (enables the style controls). */
  styleKey?: string;
  help?: string;
  min?: number;
  max?: number;
  step?: number;
  options?: { value: string; label: string }[];
  /** Sub-fields of each list item (type 'list'). */
  item?: Field[];
  /** Label for list items, e.g. "Card". */
  itemLabel?: string;
  /** Max characters (auto-fit still applies). */
  maxLength?: number;
};

/** `view`: where in the scene (0–1) the editor jumps to show its copy (default 0.5). */
export type SceneDef = { id: string; name: string; start: number; end: number; view?: number };
export type TrackDef = { id: string; label: string };

export type AdTemplate = {
  id: AdId;
  number: string;
  title: string;
  component: React.FC<Record<string, unknown>>;
  /** Source timeline in frames @ 60 fps. */
  duration: number;
  defaultProps: Record<string, unknown>;
  scenes: SceneDef[];
  fields: Field[];
  /** Text style targets. */
  textStyles: { key: string; label: string; scene: string }[];
  /** Motion sliders this template honours. */
  tuning: TuningKey[];
  tracks: TrackDef[];
  soundEvents: (props: Record<string, unknown>, tuning: typeof DEFAULT_TUNING) => SoundEvent[];
  validate?: (props: Record<string, unknown>) => ValidationIssue[];
  renderFile: string;
};

/** Track ids for ads whose events predate track tagging (keeps their code untouched). */
const SOUND_TRACK: Partial<Record<SoundId, string>> = {
  bedVault: 'music', bedCheckout: 'music', bedLaunch: 'music',
  tickA: 'ticks', tickB: 'ticks', tickC: 'ticks', tickLock: 'ticks',
  whoosh: 'whoosh', whooshShort: 'whoosh', whooshDeep: 'whoosh',
  impact: 'impact', deepImpact: 'impact',
  pop: 'ui', popHigh: 'ui', select: 'ui',
  chime: 'chime', riser: 'riser', riserLong: 'riser', outro: 'outro',
};
export const trackOf = (e: SoundEvent) => e.track ?? SOUND_TRACK[e.sound] ?? 'sfx';
const tag = (ev: SoundEvent[]) => ev.map((e) => ({ ...e, track: trackOf(e) }));

const COMMON_TRACKS: TrackDef[] = [
  { id: 'music', label: 'Music bed' },
  { id: 'whoosh', label: 'Whooshes & transitions' },
  { id: 'impact', label: 'Bass hits' },
  { id: 'ui', label: 'Pops & selects' },
  { id: 'chime', label: 'Chimes' },
  { id: 'riser', label: 'Riser' },
  { id: 'outro', label: 'Logo sting' },
];

const brandFields = (scene: string): Field[] => [
  { path: 'brand.logoSrc', label: 'Logo (light, for dark backgrounds)', type: 'image', scene },
  { path: 'brand.logoOnLightSrc', label: 'Logo (dark, for light backgrounds)', type: 'image', scene },
  { path: 'brand.colors.deepOcean', label: 'Deep Ocean', type: 'color', scene },
  { path: 'brand.colors.darkTeal', label: 'Dark Teal', type: 'color', scene },
  { path: 'brand.colors.primaryTeal', label: 'Primary Teal', type: 'color', scene },
  { path: 'brand.colors.brightAqua', label: 'Bright Aqua', type: 'color', scene },
  { path: 'brand.colors.softMint', label: 'Soft Mint', type: 'color', scene },
  { path: 'brand.colors.gold', label: 'Featured Gold', type: 'color', scene },
];

const CARD_THEMES = ['silver', 'emerald', 'blue', 'purple', 'aqua', 'gold', 'featured'].map((v) => ({ value: v, label: v[0].toUpperCase() + v.slice(1) }));
const cardFields: Field[] = [
  { path: 'theme', label: 'Theme', type: 'select', options: CARD_THEMES },
  { path: 'label', label: 'Label', type: 'text', maxLength: 18 },
  { path: 'value', label: 'Value', type: 'text', maxLength: 8 },
  { path: 'unit', label: 'Unit', type: 'text', maxLength: 10 },
  { path: 'note', label: 'Note', type: 'text', maxLength: 22 },
];

const find = (id: AdId) => ADS.find((a) => a.id === id)!;

const vault = find('TheVault');
const checkout = find('Checkout');
const launch = find('LaunchCase');

export const TEMPLATES: AdTemplate[] = [
  {
    id: 'TheVault',
    number: vault.number,
    title: vault.title,
    component: vault.component,
    duration: VAULT_TIMING.duration,
    defaultProps: vault.defaultProps as unknown as Record<string, unknown>,
    renderFile: vault.renderFile,
    scenes: [
      { id: 'intro', name: 'Intro', start: 0, end: 45 },
      { id: 'carousel', name: 'Carousel', start: 45, end: 312 },
      { id: 'reveal', name: 'Reveal', start: 312, end: 372 },
      { id: 'panel', name: 'Offer panel', start: 372, end: 570 },
      { id: 'outro', name: 'Outro', start: 570, end: 660, view: 0.75 },
    ],
    fields: [
      { path: 'kicker', label: 'Kicker above the carousel', type: 'text', scene: 'carousel', styleKey: 'kicker', maxLength: 30 },
      { path: 'cards', label: 'Carousel cards', type: 'list', scene: 'carousel', item: cardFields, itemLabel: 'Card' },
      { path: 'featured', label: 'Featured card', type: 'group', scene: 'reveal', item: cardFields },
      { path: 'panel.header', label: 'Panel header', type: 'text', scene: 'panel', styleKey: 'panel.header', maxLength: 22 },
      { path: 'panel.headline', label: 'Panel headline (one line each · *gold* _aqua_)', type: 'lines', scene: 'panel', styleKey: 'panel.headline' },
      { path: 'panel.supporting', label: 'Supporting line', type: 'text', scene: 'panel', styleKey: 'panel.supporting', maxLength: 60 },
      { path: 'banners', label: 'Information banners (one per line)', type: 'lines', scene: 'panel', styleKey: 'banners' },
      { path: 'outroTagline', label: 'Outro tagline (optional)', type: 'text', scene: 'outro', styleKey: 'outroTagline', maxLength: 48 },
      ...brandFields('outro'),
    ],
    textStyles: [
      { key: 'kicker', label: 'Kicker', scene: 'carousel' },
      { key: 'panel.header', label: 'Panel header', scene: 'panel' },
      { key: 'panel.headline', label: 'Panel headline', scene: 'panel' },
      { key: 'panel.supporting', label: 'Supporting line', scene: 'panel' },
      { key: 'banners', label: 'Banners', scene: 'panel' },
      { key: 'outroTagline', label: 'Outro tagline', scene: 'outro' },
    ],
    tuning: ['motionBlur', 'cameraZoom', 'cameraMove', 'spring', 'bounce', 'carouselSpeed', 'cardSize', 'cardSpacing', 'glow', 'textSpeed'],
    tracks: [{ id: 'ticks', label: 'Carousel ticks' }, ...COMMON_TRACKS],
    soundEvents: (p, t) => tag(vaultSoundEvents(p.banners as string[], carouselFromTuning(t))),
  },
  {
    id: 'Checkout',
    number: checkout.number,
    title: checkout.title,
    component: checkout.component,
    duration: CHECKOUT_TIMING.duration,
    defaultProps: checkout.defaultProps as unknown as Record<string, unknown>,
    renderFile: checkout.renderFile,
    scenes: [
      { id: 'hook', name: 'Hook', start: 0, end: 90 },
      { id: 'push', name: 'Camera push', start: 90, end: 138 },
      { id: 'cart', name: 'Cart', start: 138, end: 228 },
      { id: 'discount', name: 'Discount', start: 228, end: 330 },
      { id: 'kinetic', name: 'Kinetic type', start: 330, end: 432 },
      { id: 'outro', name: 'Outro', start: 432, end: 600 },
    ],
    fields: [
      { path: 'hook.headline', label: 'Hook headline', type: 'text', scene: 'hook', styleKey: 'hook.headline', maxLength: 24 },
      { path: 'hook.off', label: 'Word under the percentage', type: 'text', scene: 'hook', styleKey: 'hook.off', maxLength: 6 },
      { path: 'discountPercent', label: 'Discount %', type: 'number', scene: 'discount', min: 0, max: 100, step: 1 },
      { path: 'currency', label: 'Currency symbol', type: 'text', scene: 'cart', maxLength: 3 },
      { path: 'pill', label: 'Pill label', type: 'text', scene: 'cart', maxLength: 28 },
      { path: 'notification', label: 'Notification ({pct} {subtotal} {savings} {total})', type: 'text', scene: 'cart', maxLength: 60 },
      {
        path: 'products', label: 'Products', type: 'list', scene: 'cart', itemLabel: 'Product',
        item: [
          { path: 'name', label: 'Name', type: 'text', maxLength: 28 },
          { path: 'detail', label: 'Detail', type: 'text', maxLength: 32 },
          { path: 'priceCents', label: 'Price (cents)', type: 'number', min: 0, max: 10_000_000, step: 1 },
        ],
      },
      { path: 'discountLabel', label: 'Discount line label', type: 'text', scene: 'discount', maxLength: 32 },
      { path: 'savingsBadge', label: 'Savings badge', type: 'text', scene: 'discount', maxLength: 28 },
      { path: 'closing.line1', label: 'Kinetic line 1', type: 'text', scene: 'kinetic', styleKey: 'kinetic.line1', maxLength: 16 },
      { path: 'closing.line2', label: 'Kinetic line 2', type: 'text', scene: 'kinetic', maxLength: 16 },
      { path: 'outro.headline', label: 'Outro headline (new line = line break)', type: 'textarea', scene: 'outro', styleKey: 'outro.headline' },
      { path: 'outro.supporting', label: 'Outro supporting', type: 'text', scene: 'outro', styleKey: 'outro.supporting', maxLength: 48 },
      { path: 'outro.disclosure', label: 'Disclosure', type: 'textarea', scene: 'outro' },
      ...brandFields('outro'),
    ],
    textStyles: [
      { key: 'hook.headline', label: 'Hook headline', scene: 'hook' },
      { key: 'hook.off', label: 'Hook “OFF”', scene: 'hook' },
      { key: 'kinetic.line1', label: 'Kinetic line 1', scene: 'kinetic' },
      { key: 'outro.headline', label: 'Outro headline', scene: 'outro' },
      { key: 'outro.supporting', label: 'Outro supporting', scene: 'outro' },
    ],
    tuning: ['motionBlur', 'cameraZoom', 'cameraMove', 'spring', 'bounce', 'glow', 'textSpeed'],
    tracks: COMMON_TRACKS,
    soundEvents: (p) => tag(checkoutSoundEvents((p.products as unknown[]).length)),
  },
  {
    id: 'LaunchCase',
    number: launch.number,
    title: launch.title,
    component: launch.component,
    duration: LAUNCH_TIMING.duration,
    defaultProps: launch.defaultProps as unknown as Record<string, unknown>,
    renderFile: launch.renderFile,
    scenes: [
      { id: 'hook', name: 'Hook', ...LAUNCH_TIMING.hook },
      { id: 'bogo', name: 'BOGO reveal', ...LAUNCH_TIMING.bogo },
      { id: 'anticipation', name: 'Anticipation', ...LAUNCH_TIMING.anticipation },
      { id: 'case', name: 'Case opening', ...LAUNCH_TIMING.caseOpen },
      { id: 'rewards', name: 'Rewards', ...LAUNCH_TIMING.rewards },
      { id: 'grand', name: 'Grand reward', ...LAUNCH_TIMING.grand },
      { id: 'outro', name: 'Brand outro', ...LAUNCH_TIMING.outro },
    ],
    fields: [
      { path: 'hook.lines', label: 'Hook (one line each · _aqua_ *gold*)', type: 'lines', scene: 'hook', styleKey: 'hook' },
      { path: 'bogo.lines', label: 'BOGO reveal lines (last line is largest)', type: 'lines', scene: 'bogo', styleKey: 'bogo' },
      { path: 'anticipation.lines', label: 'Anticipation lines', type: 'lines', scene: 'anticipation', styleKey: 'anticipation' },
      { path: 'caseScene.bodyImage', label: 'Case body (open-case art, lower half)', type: 'image', scene: 'case' },
      { path: 'caseScene.lidInnerImage', label: 'Case lid interior', type: 'image', scene: 'case' },
      { path: 'caseScene.lidTopImage', label: 'Case lid outer face', type: 'image', scene: 'case' },
      { path: 'caseScene.latchLeftImage', label: 'Left latch', type: 'image', scene: 'case' },
      { path: 'caseScene.latchRightImage', label: 'Right latch', type: 'image', scene: 'case' },
      { path: 'caseColors.shell', label: 'Case shell colour', type: 'color', scene: 'case' },
      { path: 'caseColors.glow', label: 'Glow / aqua', type: 'color', scene: 'case' },
      { path: 'caseColors.gold', label: 'Gold', type: 'color', scene: 'bogo' },
      { path: 'caseColors.background', label: 'Background', type: 'color', scene: 'hook' },
      { path: 'rewards.header', label: 'Rewards header', type: 'text', scene: 'rewards', styleKey: 'rewards.header', maxLength: 40 },
      {
        path: 'rewards.items', label: 'Rewards (in order)', type: 'list', scene: 'rewards', itemLabel: 'Reward',
        item: [
          { path: 'title', label: 'Title', type: 'text' },
          { path: 'rarity', label: 'Rarity', type: 'select', options: ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary', 'Mythic'].map((v) => ({ value: v, label: v })) },
          { path: 'image', label: 'Card artwork', type: 'image' },
          { path: 'includesBogo', label: 'Includes BOGO', type: 'toggle' },
        ],
      },
      { path: 'grand.kicker', label: 'Kicker', type: 'text', scene: 'grand', styleKey: 'grand.kicker', maxLength: 20 },
      { path: 'grand.lineTop', label: 'Line above amount', type: 'text', scene: 'grand', styleKey: 'grand.lines', maxLength: 12 },
      { path: 'grand.plus', label: 'Plus sign', type: 'text', scene: 'grand', maxLength: 2 },
      { path: 'grand.amount', label: 'Amount (largest)', type: 'text', scene: 'grand', styleKey: 'grand.amount', maxLength: 8 },
      { path: 'grand.lineBottom', label: 'Line below amount', type: 'text', scene: 'grand', styleKey: 'grand.lines', maxLength: 18 },
      { path: 'grand.note', label: 'Not-guaranteed note', type: 'text', scene: 'grand', styleKey: 'grand.note', maxLength: 60 },
      { path: 'grand.rewardIndex', label: 'Top reward card (0 = first … 8 = ninth)', type: 'number', scene: 'grand', min: 0, max: 8, step: 1 },
      { path: 'outro.title', label: 'Outro title', type: 'text', scene: 'outro', styleKey: 'outro.title', maxLength: 24 },
      { path: 'outro.tagline', label: 'Outro tagline', type: 'text', scene: 'outro', styleKey: 'outro.tagline', maxLength: 32 },
      { path: 'outro.closing', label: 'Closing text', type: 'text', scene: 'outro', styleKey: 'outro.closing', maxLength: 48 },
      { path: 'outro.terms', label: 'On-screen terms', type: 'textarea', scene: 'outro', styleKey: 'outro.terms' },
      { path: 'claimsBogoGuaranteed', label: 'Ad claims every case includes BOGO', type: 'toggle', scene: 'outro' },
      { path: 'promotion.status', label: 'Promotion status', type: 'select', scene: 'outro', options: [{ value: 'draft', label: 'Draft' }, { value: 'approved', label: 'Approved' }] },
      { path: 'promotion.officialRules', label: 'Official rules', type: 'textarea', scene: 'outro' },
      { path: 'promotion.eligibility', label: 'Eligibility', type: 'textarea', scene: 'outro' },
      { path: 'promotion.entryMethod', label: 'Entry method', type: 'textarea', scene: 'outro' },
      { path: 'promotion.prizeDisclosure', label: 'Prize disclosure', type: 'textarea', scene: 'outro' },
      { path: 'promotion.restrictions', label: 'Restrictions', type: 'textarea', scene: 'outro' },
      ...brandFields('outro').slice(0, 1),
    ],
    textStyles: [
      { key: 'hook', label: 'Hook', scene: 'hook' },
      { key: 'bogo', label: 'BOGO reveal', scene: 'bogo' },
      { key: 'anticipation', label: 'Anticipation', scene: 'anticipation' },
      { key: 'rewards.header', label: 'Rewards header', scene: 'rewards' },
      { key: 'grand.kicker', label: 'Top reward kicker', scene: 'grand' },
      { key: 'grand.lines', label: 'Top reward lines', scene: 'grand' },
      { key: 'grand.amount', label: 'Amount', scene: 'grand' },
      { key: 'grand.note', label: 'Not-guaranteed note', scene: 'grand' },
      { key: 'outro.title', label: 'Outro title', scene: 'outro' },
      { key: 'outro.tagline', label: 'Outro tagline', scene: 'outro' },
      { key: 'outro.closing', label: 'Closing text', scene: 'outro' },
      { key: 'outro.terms', label: 'Terms', scene: 'outro' },
    ],
    tuning: ['motionBlur', 'spring', 'bounce', 'caseSpeed', 'shadow', 'glow', 'backgroundMotion', 'textSpeed', 'float'],
    tracks: [...LAUNCH_TRACKS],
    soundEvents: (p) => launchSoundEvents(((p as unknown as LaunchCaseProps).rewards?.items ?? []).length),
    validate: (p) => {
      const lp = p as unknown as LaunchCaseProps;
      return validateLaunchPromotion({ rewards: lp.rewards.items, claimsBogoGuaranteed: lp.claimsBogoGuaranteed, promotion: lp.promotion, termsText: lp.outro.terms });
    },
  },
];

export const templateById = (id: string) => TEMPLATES.find((t) => t.id === id) ?? TEMPLATES[0];

// ───────────── path helpers (immutable)
export function getPath(obj: unknown, path: string): unknown {
  return path.split('.').reduce<unknown>((o, k) => (o == null ? undefined : (o as Record<string, unknown>)[k]), obj);
}
export function setPath<T>(obj: T, path: string, value: unknown): T {
  const [k, ...rest] = path.split('.');
  const src = (obj ?? {}) as Record<string, unknown>;
  const copy: Record<string, unknown> | unknown[] = Array.isArray(src) ? [...src] : { ...src };
  (copy as Record<string, unknown>)[k] = rest.length ? setPath(src[k], rest.join('.'), value) : value;
  return copy as T;
}
