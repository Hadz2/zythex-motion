/**
 * Renders one dashboard export job (public/jobs/<id>/job.json) through the
 * "Studio" composition. Called by .github/workflows/render-job.yml.
 *
 *   npx tsx scripts/render-job.ts <jobId>
 */
import { bundle } from '@remotion/bundler';
import { renderMedia, selectComposition } from '@remotion/renderer';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { StudioProps } from '../src/engine/Studio';

type Job = {
  id: string;
  name: string;
  studio: StudioProps;
  output: { resolution: '720p' | '1080p'; fps: 30 | 60; quality: 'standard' | 'high' | 'maximum' };
};

const root = join(import.meta.dirname, '..');
const jobId = process.argv[2];
if (!jobId || !/^[a-z0-9][a-z0-9-]{5,62}$/.test(jobId)) throw new Error('job id required');
const job: Job = JSON.parse(readFileSync(join(root, 'public', 'jobs', jobId, 'job.json'), 'utf8'));
const outDir = join(root, 'out', 'jobs', jobId);
mkdirSync(outDir, { recursive: true });

// Asset references point at files staged next to the job.
const assets = Object.fromEntries(Object.entries(job.studio.assets ?? {}).map(([k, v]) => [k, v.replace(/^\/+/, '')]));
for (const v of Object.values(assets)) if (!v.startsWith(`jobs/${jobId}/`)) throw new Error(`asset outside job folder: ${v}`);
const inputProps: StudioProps = { ...job.studio, assets, fps: job.output.fps === 30 ? 30 : 60, quality: 'full' };

const scale = job.output.resolution === '720p' ? 2 / 3 : 1;
const kbps = { standard: 8000, high: 16000, maximum: 28000 }[job.output.quality] * (scale < 1 ? 0.5 : 1) * (inputProps.fps === 30 ? 0.7 : 1);

const serveUrl = await bundle({ entryPoint: join(root, 'src', 'index.ts'), publicDir: join(root, 'public') });
const composition = await selectComposition({ serveUrl, id: 'Studio', inputProps });
const raw = join(outDir, 'raw.mp4');
let last = -1;
await renderMedia({
  serveUrl,
  composition,
  inputProps,
  codec: 'h264',
  audioCodec: 'aac',
  audioBitrate: '320k',
  videoBitrate: `${Math.round(kbps)}k`,
  pixelFormat: 'yuv420p',
  scale,
  outputLocation: raw,
  onProgress: ({ progress }) => {
    const p = Math.floor(progress * 20);
    if (p !== last) console.log(`render ${Math.round(progress * 100)}%`);
    last = p;
  },
});

// True-peak safety limiter (−1 dBFS) so no replacement sound or mix setting can clip. Video is copied untouched.
const out = join(outDir, 'output.mp4');
try {
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', raw, '-c:v', 'copy', '-af', 'alimiter=limit=0.891:level=false', '-c:a', 'aac', '-b:a', '320k', '-movflags', '+faststart', out], { stdio: 'inherit' });
} catch {
  console.warn('ffmpeg limiter unavailable — publishing the unlimited render');
  renameSync(raw, out);
}
writeFileSync(join(outDir, 'result.json'), JSON.stringify({ id: jobId, name: job.name, finishedAt: new Date().toISOString(), output: job.output, width: Math.round(1080 * scale), height: Math.round(1920 * scale) }, null, 2));
console.log('done', out);
