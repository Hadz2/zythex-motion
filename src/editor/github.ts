/**
 * Server-side rendering via GitHub Actions, driven from the phone.
 *
 * The user's fine-grained GitHub token is stored ONLY on their device
 * (IndexedDB) and sent only to api.github.com. Nothing secret is bundled into
 * the site. The token needs access to this one repository with
 * "Contents: read & write" and "Actions: read & write".
 */
import type { AdDocument } from '../engine/document';
import { studioPropsFor } from '../engine/Studio';
import { idb, type StoredAsset } from './storage';

export type GhSettings = { repo: string; token: string; ref: string };
export type ExportOptions = { resolution: '720p' | '1080p'; fps: 30 | 60; quality: 'standard' | 'high' | 'maximum' };
export const JOBS_BRANCH = 'render-jobs';
export const WORKFLOW = 'render-job.yml';

const API = 'https://api.github.com';

async function gh<T>(s: GhSettings, path: string, init: RequestInit = {}, accept = 'application/vnd.github+json'): Promise<T> {
  const r = await fetch(`${API}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${s.token}`, Accept: accept, 'X-GitHub-Api-Version': '2022-11-28', ...(init.body ? { 'Content-Type': 'application/json' } : {}) },
  });
  if (!r.ok) {
    let msg = `${r.status} ${r.statusText}`;
    try {
      msg = ((await r.json()) as { message?: string }).message ?? msg;
    } catch {
      /* ignore */
    }
    const e = new Error(`GitHub: ${msg}`) as Error & { status: number };
    e.status = r.status;
    throw e;
  }
  if (r.status === 204) return undefined as T;
  if (accept === 'application/vnd.github.raw') return (await r.blob()) as T;
  return (await r.json()) as T;
}

const b64 = async (blob: Blob) => {
  const buf = new Uint8Array(await blob.arrayBuffer());
  let s = '';
  for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode(...buf.subarray(i, i + 0x8000));
  return btoa(s);
};
const b64text = (t: string) => b64(new Blob([t]));

export async function checkAccess(s: GhSettings) {
  const repo = await gh<{ full_name: string; private: boolean; default_branch: string; permissions?: { push?: boolean } }>(s, `/repos/${s.repo}`);
  await gh(s, `/repos/${s.repo}/actions/workflows/${WORKFLOW}`).catch((e) => {
    throw new Error(e.status === 404 ? `The workflow ${WORKFLOW} is not on the default branch yet. Merge the Zythex Motion branch first.` : e.message);
  });
  return repo;
}

async function ensureBranch(s: GhSettings) {
  try {
    await gh(s, `/repos/${s.repo}/git/ref/heads/${JOBS_BRANCH}`);
  } catch (e) {
    if ((e as { status?: number }).status !== 404) throw e;
    const repo = await gh<{ default_branch: string }>(s, `/repos/${s.repo}`);
    const head = await gh<{ object: { sha: string } }>(s, `/repos/${s.repo}/git/ref/heads/${repo.default_branch}`);
    await gh(s, `/repos/${s.repo}/git/refs`, { method: 'POST', body: JSON.stringify({ ref: `refs/heads/${JOBS_BRANCH}`, sha: head.object.sha }) });
  }
}

async function putFile(s: GhSettings, path: string, content: string, message: string) {
  let sha: string | undefined;
  try {
    sha = (await gh<{ sha: string }>(s, `/repos/${s.repo}/contents/${path}?ref=${JOBS_BRANCH}`)).sha;
  } catch {
    /* new file */
  }
  await gh(s, `/repos/${s.repo}/contents/${path}`, { method: 'PUT', body: JSON.stringify({ message, content, branch: JOBS_BRANCH, sha }) });
}

const EXT: Record<string, string> = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/svg+xml': 'svg', 'image/gif': 'gif', 'audio/mpeg': 'mp3', 'audio/mp3': 'mp3', 'audio/wav': 'wav', 'audio/x-wav': 'wav', 'audio/wave': 'wav', 'audio/mp4': 'm4a', 'audio/x-m4a': 'm4a', 'audio/aac': 'aac' };

/** Every asset:<id> referenced by a project. */
export function referencedAssets(doc: AdDocument): string[] {
  const ids = new Set<string>();
  const walk = (v: unknown) => {
    if (typeof v === 'string' && v.startsWith('asset:')) ids.add(v.slice(6));
    else if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === 'object') Object.values(v).forEach(walk);
  };
  walk(doc.props);
  walk(doc.audio);
  return [...ids];
}

export type Progress = (msg: string) => void;

/** Commit the job (+ assets) to the render-jobs branch and start the workflow. Returns the job id. */
export async function submitJob(s: GhSettings, doc: AdDocument, opts: ExportOptions, progress: Progress): Promise<string> {
  const slug = doc.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 24) || 'ad';
  const jobId = `${slug}-${Date.now().toString(36)}`;
  progress('Preparing branch…');
  await ensureBranch(s);
  const assets: Record<string, string> = {};
  const ids = referencedAssets(doc);
  for (let i = 0; i < ids.length; i++) {
    const a = await idb.get<StoredAsset>('assets', ids[i]);
    if (!a) throw new Error(`An uploaded file used by this project is missing (asset ${ids[i]}). Re-upload it.`);
    const file = `${a.id}.${EXT[a.type] ?? 'bin'}`;
    progress(`Uploading asset ${i + 1}/${ids.length}…`);
    await putFile(s, `${JOBS_BRANCH}/${jobId}/assets/${file}`, await b64(a.blob), `Job ${jobId}: asset ${file}`);
    assets[a.id] = `jobs/${jobId}/assets/${file}`;
  }
  const job = { id: jobId, name: doc.name, createdAt: new Date().toISOString(), studio: studioPropsFor(doc, { assets, fps: opts.fps, quality: 'full' }), output: opts };
  progress('Uploading project…');
  await putFile(s, `${JOBS_BRANCH}/${jobId}/job.json`, await b64text(JSON.stringify(job, null, 2)), `Job ${jobId}`);
  progress('Starting render…');
  await gh(s, `/repos/${s.repo}/actions/workflows/${WORKFLOW}/dispatches`, { method: 'POST', body: JSON.stringify({ ref: s.ref, inputs: { job_id: jobId } }) });
  return jobId;
}

export type RunInfo = { id: number; status: string; conclusion: string | null; html_url: string; display_title: string; created_at: string };

export async function findRun(s: GhSettings, jobId: string): Promise<RunInfo | null> {
  const r = await gh<{ workflow_runs: RunInfo[] }>(s, `/repos/${s.repo}/actions/workflows/${WORKFLOW}/runs?event=workflow_dispatch&per_page=30`);
  return r.workflow_runs.find((w) => w.display_title.includes(jobId)) ?? null;
}

export async function downloadOutput(s: GhSettings, jobId: string): Promise<Blob> {
  const blob = await gh<Blob>(s, `/repos/${s.repo}/contents/${JOBS_BRANCH}/${jobId}/output.mp4?ref=${JOBS_BRANCH}`, {}, 'application/vnd.github.raw');
  return new Blob([blob], { type: 'video/mp4' });
}
