/**
 * Verifies the editing studio's render path: an UNEDITED project rendered
 * through the "Studio" composition must be pixel-identical to the original
 * composition. Usage: npx tsx scripts/studio-regression.ts <outDir>
 */
import { bundle } from '@remotion/bundler';
import { renderStill, selectComposition } from '@remotion/renderer';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { newDocument } from '../src/engine/document';
import { studioPropsFor } from '../src/engine/Studio';

const root = join(import.meta.dirname, '..');
const out = process.argv[2] ?? 'out/studio-regression';
mkdirSync(out, { recursive: true });
const FRAMES: Record<string, number[]> = {
  TheVault: [0, 100, 200, 296, 335, 400, 540, 659],
  Checkout: [0, 60, 115, 230, 330, 430, 599],
  LaunchCase: [0, 130, 250, 372, 440, 520, 640, 899],
};
const serveUrl = await bundle({ entryPoint: join(root, 'src', 'index.ts'), publicDir: join(root, 'public') });
let failures = 0;
for (const id of Object.keys(FRAMES) as ('TheVault' | 'Checkout' | 'LaunchCase')[]) {
  const direct = await selectComposition({ serveUrl, id, inputProps: {} });
  const sp = studioPropsFor(newDocument(id, { id: 'regression' }));
  const studio = await selectComposition({ serveUrl, id: 'Studio', inputProps: sp });
  if (studio.durationInFrames !== direct.durationInFrames) {
    console.log(`✗ ${id}: duration ${studio.durationInFrames} ≠ ${direct.durationInFrames}`);
    failures++;
  }
  for (const f of FRAMES[id]) {
    const a = join(out, `${id}-${f}-direct.png`);
    const b = join(out, `${id}-${f}-studio.png`);
    await renderStill({ serveUrl, composition: direct, frame: f, output: a, scale: 0.5 });
    await renderStill({ serveUrl, composition: studio, frame: f, output: b, scale: 0.5, inputProps: sp });
    let ae = '0';
    try {
      execFileSync('compare', ['-metric', 'AE', a, b, 'null:'], { stdio: 'pipe' });
    } catch (e) {
      ae = String((e as { stderr: Buffer }).stderr).trim();
    }
    if (ae !== '0') failures++;
    console.log(`${ae === '0' ? '✓' : '✗'} ${id} frame ${f}: ${ae} px differ`);
  }
}
console.log(failures ? `${failures} mismatches` : 'All studio renders identical to the originals.');
process.exit(failures ? 1 : 0);
