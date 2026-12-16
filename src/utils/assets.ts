import { staticFile } from 'remotion';

/**
 * Asset references used in ad props:
 *   "asset:<id>"            → user upload (IndexedDB in the dashboard, staged file in renders)
 *   "brand/logos/x.svg"     → file in public/
 *   "https://…", "data:…", "blob:…" → passed through
 */
let assetMap: Record<string, string> = {};
export const setAssetMap = (m: Record<string, string>) => {
  assetMap = m;
};

export function resolveAsset(src: string): string {
  if (src.startsWith('asset:')) {
    const hit = assetMap[src.slice(6)];
    return hit ? resolveAsset(hit) : '';
  }
  if (/^(https?:|data:|blob:|\/)/.test(src)) return src;
  return staticFile(src);
}
