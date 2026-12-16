import { useEffect, useState } from 'react';
import { continueRender, delayRender, staticFile } from 'remotion';
import { FONT_FAMILY, FONT_FILES } from '../config/brand';

let fontPromise: Promise<void> | null = null;

/** Loads Switzer once per page (Player and renderer). Failures fall back silently. */
export function loadBrandFonts(): Promise<void> {
  if (fontPromise) return fontPromise;
  if (typeof document === 'undefined' || typeof FontFace === 'undefined') return Promise.resolve();
  fontPromise = Promise.all(
    FONT_FILES.map(async ({ file, weight }) => {
      try {
        const face = new FontFace(FONT_FAMILY, `url(${staticFile(file)}) format('woff2')`, { weight: String(weight), style: 'normal', display: 'block' });
        await face.load();
        document.fonts.add(face);
      } catch {
        // Font missing → fallback stack in config/brand.ts takes over.
      }
    }),
  ).then(() => undefined);
  return fontPromise;
}

/** Blocks rendering until brand fonts are ready, so frame 0 never shows a fallback face. */
export function useBrandFonts() {
  const [handle] = useState(() => delayRender('Loading Switzer'));
  useEffect(() => {
    loadBrandFonts().finally(() => continueRender(handle));
  }, [handle]);
}
