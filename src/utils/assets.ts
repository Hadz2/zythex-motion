import { staticFile } from 'remotion';

/** Resolve a logo/image reference: absolute URLs and data: URLs pass through, else public/ path. */
export function resolveAsset(src: string): string {
  if (/^(https?:|data:|blob:|\/)/.test(src)) return src;
  return staticFile(src);
}
