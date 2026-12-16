#!/usr/bin/env node
/**
 * Downloads Switzer (Regular, Medium, Bold, Black) from Fontshare into
 * public/fonts. Switzer is free for commercial use under the ITF Free Font
 * License, but that license forbids redistributing the files through a
 * repository — so they are fetched at install time instead of committed.
 *
 * Non-fatal: if the download fails the project falls back to Inter/system
 * sans-serif (see src/config/brand.ts → fontStack).
 */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { unzipSync } from 'fflate';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dest = join(root, 'public', 'fonts');
const weights = ['Regular', 'Medium', 'Bold', 'Black'];
mkdirSync(dest, { recursive: true });

if (weights.every((w) => existsSync(join(dest, `Switzer-${w}.woff2`)))) {
  console.log('[fonts] Switzer already present.');
  process.exit(0);
}

try {
  const res = await fetch('https://api.fontshare.com/v2/fonts/download/switzer');
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const files = unzipSync(new Uint8Array(await res.arrayBuffer()));
  const pick = (name) => Object.keys(files).find((k) => k.endsWith(`/${name}`) || k === name);
  for (const w of weights) {
    const key = Object.keys(files).find((k) => k.endsWith(`WEB/fonts/Switzer-${w}.woff2`)) ?? pick(`Switzer-${w}.woff2`);
    if (!key) throw new Error(`Switzer-${w}.woff2 missing in archive`);
    writeFileSync(join(dest, `Switzer-${w}.woff2`), files[key]);
  }
  const lic = pick('FFL.txt');
  if (lic) writeFileSync(join(dest, 'FFL.txt'), files[lic]);
  console.log('[fonts] Switzer downloaded from Fontshare.');
} catch (err) {
  console.warn(`[fonts] Could not download Switzer (${err.message}). Falling back to system sans-serif.`);
}
