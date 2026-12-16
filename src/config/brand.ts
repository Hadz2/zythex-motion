/**
 * Zythex Labs brand tokens. Every composition reads colours and typography
 * from here (or from the `brand` input prop that is seeded from here), so a
 * palette change propagates to every scene.
 */
export type BrandColors = {
  deepOcean: string;
  darkTeal: string;
  primaryTeal: string;
  brightAqua: string;
  softMint: string;
  offWhite: string;
  white: string;
  ink: string;
  /** Premium accent used for featured treatments. */
  gold: string;
};

export const DEFAULT_COLORS: BrandColors = {
  deepOcean: '#032F35',
  darkTeal: '#005D63',
  primaryTeal: '#008F92',
  brightAqua: '#36D6CE',
  softMint: '#DDF7F3',
  offWhite: '#F7FAF9',
  white: '#FFFFFF',
  ink: '#10191B',
  gold: '#E2B95C',
};

export const COLOR_LABELS: Record<keyof BrandColors, string> = {
  deepOcean: 'Deep Ocean',
  darkTeal: 'Dark Teal',
  primaryTeal: 'Primary Teal',
  brightAqua: 'Bright Aqua',
  softMint: 'Soft Mint',
  offWhite: 'Off White',
  white: 'White',
  ink: 'Ink',
  gold: 'Featured Gold',
};

/** Switzer from Fontshare (fetched by scripts/fetch-fonts.mjs), with fallbacks. */
export const FONT_FAMILY = 'Switzer';
export const fontStack = `'${FONT_FAMILY}', 'Inter', 'Helvetica Neue', Arial, sans-serif`;

export const FONT_WEIGHTS = {
  regular: 400,
  medium: 500,
  bold: 700,
  black: 900,
} as const;

export const FONT_FILES: { file: string; weight: number }[] = [
  { file: 'fonts/Switzer-Regular.woff2', weight: 400 },
  { file: 'fonts/Switzer-Medium.woff2', weight: 500 },
  { file: 'fonts/Switzer-Bold.woff2', weight: 700 },
  { file: 'fonts/Switzer-Black.woff2', weight: 900 },
];

/** Shared, editable brand settings passed into every composition. */
export type BrandSettings = {
  colors: BrandColors;
  /**
   * Optional custom logo (URL, staticFile path such as "logos/zythex.svg",
   * or a data: URL from the preview editor). `null` = built-in placeholder.
   */
  logoSrc: string | null;
  /** Optional variant for light backgrounds (e.g. the teal wordmark). */
  logoOnLightSrc?: string | null;
  /** Force a custom logo to pure white on dark backgrounds. */
  tintLogoOnDark: boolean;
  brandName: string;
};

export const DEFAULT_BRAND: BrandSettings = {
  colors: DEFAULT_COLORS,
  // Official Zythex Labs wordmarks (from zythexlabs.com). Set logoSrc to null
  // to fall back to the built-in placeholder mark.
  logoSrc: 'brand/logos/zythex-white.svg',
  logoOnLightSrc: 'brand/logos/zythex-teal.svg',
  tintLogoOnDark: true,
  brandName: 'ZYTHEX',
};
