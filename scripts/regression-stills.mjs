#!/usr/bin/env node
/**
 * Regression guard for the original ads. Renders fixed frames of TheVault and
 * Checkout to a folder so they can be pixel-compared before/after a refactor.
 *   node scripts/regression-stills.mjs <outDir> [propsJsonFile]
 */
import { bundle } from '@remotion/bundler';
import { renderStill, selectComposition } from '@remotion/renderer';
import { mkdirSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = process.argv[2];
const extra = process.argv[3] ? JSON.parse(readFileSync(process.argv[3], 'utf8')) : {};
mkdirSync(out, { recursive: true });
const FRAMES = {
  TheVault: [0, 30, 100, 140, 200, 260, 296, 318, 335, 350, 400, 470, 540, 590, 659],
  Checkout: [0, 20, 60, 100, 115, 160, 230, 270, 300, 330, 345, 380, 430, 470, 599],
};
const serveUrl = await bundle({ entryPoint: join(root, 'src', 'index.ts'), publicDir: join(root, 'public') });
for (const id of Object.keys(FRAMES)) {
  const composition = await selectComposition({ serveUrl, id, inputProps: extra[id] ?? {} });
  for (const frame of FRAMES[id]) {
    await renderStill({ serveUrl, composition, frame, output: join(out, `${id}-${String(frame).padStart(3, '0')}.png`), scale: 0.5, inputProps: extra[id] ?? {} });
  }
  console.log('✓', id);
}
