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

/** Plus Jakarta Sans — the zythexlabs.com typeface (OFL, public/fonts). Used by the Launch Case ad. */
export const DISPLAY_FAMILY = 'Plus Jakarta Sans';
export const displayStack = `'${DISPLAY_FAMILY}', 'Switzer', 'Helvetica Neue', Arial, sans-serif`;
let displayPromise: Promise<void> | null = null;
export function loadDisplayFont(): Promise<void> {
  if (displayPromise) return displayPromise;
  if (typeof document === 'undefined' || typeof FontFace === 'undefined') return Promise.resolve();
  displayPromise = (async () => {
    try {
      const face = new FontFace(DISPLAY_FAMILY, `url(${staticFile('fonts/PlusJakartaSans-Variable.woff2')}) format('woff2')`, { weight: '200 800', style: 'normal', display: 'block' });
      await face.load();
      document.fonts.add(face);
    } catch {
      // fallback stack
    }
  })();
  return displayPromise;
}

/** Blocks rendering until both families are loaded; returns true once ready (re-renders then). */
export function useDisplayFonts(): boolean {
  const [handle] = useState(() => delayRender('Loading Plus Jakarta Sans'));
  const [ready, setReady] = useState(false);
  useEffect(() => {
    Promise.all([loadBrandFonts(), loadDisplayFont()]).finally(() => {
      setReady(true);
      continueRender(handle);
    });
  }, [handle]);
  return ready;
}

const measureCache = new Map<string, number>();
let measureCtx: CanvasRenderingContext2D | null = null;
/**
 * Width in em of a single line, measured with the real (loaded) font. Identical
 * in the Player and the renderer, since both are Chromium with the same file.
 */
export function measureEm(text: string, weight: number, family = displayStack, letterSpacingEm = 0): number {
  const key = `${family}|${weight}|${letterSpacingEm}|${text}`;
  const hit = measureCache.get(key);
  if (hit !== undefined) return hit;
  if (typeof document === 'undefined') return text.length * 0.62;
  measureCtx ??= document.createElement('canvas').getContext('2d');
  if (!measureCtx) return text.length * 0.62;
  measureCtx.font = `${weight} 100px ${family}`;
  const em = measureCtx.measureText(text).width / 100 + letterSpacingEm * [...text].length;
  // Only cache once the face is really available, so a fallback measurement is never kept.
  if (document.fonts.check(`${weight} 100px '${DISPLAY_FAMILY}'`)) measureCache.set(key, em);
  return em;
}

/** Largest size ≤ maxSize at which `text` fits in maxWidth. */
export function fitSize(text: string, maxWidth: number, maxSize: number, weight = 800, letterSpacingEm = 0, family = displayStack): number {
  const em = measureEm(text, weight, family, letterSpacingEm);
  return Math.floor(Math.min(maxSize, maxWidth / Math.max(0.3, em)));
}
