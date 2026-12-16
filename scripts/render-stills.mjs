#!/usr/bin/env node
/**
 * Renders representative frames of every scene to out/stills for QA.
 *   node scripts/render-stills.mjs [CompositionId] [frame,frame,...] [scale]
 */
import { bundle } from '@remotion/bundler';
import { renderStill, selectComposition } from '@remotion/renderer';
import { mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'out', 'stills');
mkdirSync(out, { recursive: true });

const DEFAULT_FRAMES = {
  TheVault: [10, 40, 70, 100, 130, 160, 200, 250, 290, 315, 330, 345, 360, 400, 460, 520, 580, 600, 659],
  Checkout: [20, 50, 89, 110, 130, 150, 190, 227, 260, 300, 329, 345, 360, 400, 440, 480, 560, 599],
};

const [, , only, framesArg, scaleArg] = process.argv;
const ids = only ? [only] : Object.keys(DEFAULT_FRAMES);
const serveUrl = await bundle({ entryPoint: join(root, 'src', 'index.ts'), publicDir: join(root, 'public') });

for (const id of ids) {
  const composition = await selectComposition({ serveUrl, id });
  const frames = framesArg ? framesArg.split(',').map(Number) : DEFAULT_FRAMES[id];
  for (const frame of frames) {
    const output = join(out, `${id}-${String(frame).padStart(3, '0')}.png`);
    await renderStill({ serveUrl, composition, frame, output, scale: Number(scaleArg ?? 0.5), chromiumOptions: { gl: 'swangle' } });
    console.log('✓', output);
  }
}
