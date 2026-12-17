import React, { useEffect, useRef, useState } from 'react';
import { defaultPropsFor, type AdDocument } from '../engine/document';
import { setPath, type AdTemplate } from '../engine/templates';
import { FieldControl, type Ctx } from './fields';
import type { AssetLib } from './useAssets';
import { checkAccess, downloadOutput, findRun, referencedAssets, submitJob, type ExportOptions, type GhSettings } from './github';
import { getSetting, idb, setSetting } from './storage';
import { Btn, ConfirmBtn, Notice, Row, Section, Segmented } from './ui';

type JobRecord = { key: string; value: { jobId: string; docId: string; name: string; createdAt: number; opts: ExportOptions; url?: string } };

const DEFAULT_GH: GhSettings = { repo: 'hadz2/zythex-motion', token: '', ref: 'main' };

/** EXPORT VIDEO — renders on GitHub Actions with the exact Studio composition used by the preview. */
export const ExportPanel: React.FC<{ doc: AdDocument; tpl: AdTemplate; update: (fn: (d: AdDocument) => AdDocument, key?: string) => void; lib: AssetLib }> = ({ doc, tpl, update, lib }) => {
  const [opts, setOpts] = useState<ExportOptions>({ resolution: '1080p', fps: 60, quality: 'high' });
  const [gh, setGh] = useState<GhSettings>(DEFAULT_GH);
  const [showSetup, setShowSetup] = useState(false);
  const [status, setStatus] = useState<string>('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [jobs, setJobs] = useState<JobRecord['value'][]>([]);
  const [video, setVideo] = useState<{ url: string; blob: Blob; name: string } | null>(null);
  const [repoInfo, setRepoInfo] = useState<{ private: boolean } | null>(null);
  const poll = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    getSetting('github', DEFAULT_GH).then((g) => {
      setGh(g);
      if (!g.token) setShowSetup(true);
    });
    idb.all<JobRecord>('settings').then((rows) => setJobs(rows.filter((r) => r.key.startsWith('job:')).map((r) => r.value).filter((j) => j.docId === doc.id).sort((a, b) => b.createdAt - a.createdAt)));
    return () => clearTimeout(poll.current);
  }, [doc.id]);

  useEffect(() => () => { if (video) URL.revokeObjectURL(video.url); }, [video]);

  const issues = tpl.validate?.(doc.props) ?? [];
  const errors = issues.filter((i) => i.level === 'error');

  const watch = (jobId: string, startedAt: number) => {
    const tick = async () => {
      try {
        const run = await findRun(gh, jobId);
        const mins = Math.floor((Date.now() - startedAt) / 60000);
        if (!run) setStatus(`Queued… (${mins} min)`);
        else if (run.status !== 'completed') setStatus(`Rendering on GitHub Actions… ${run.status.replace('_', ' ')} (${mins} min)`);
        else if (run.conclusion === 'success') {
          setStatus('Downloading video…');
          const blob = await downloadOutput(gh, jobId);
          setVideo({ url: URL.createObjectURL(blob), blob, name: `${doc.name.replace(/[^\w-]+/g, '-')}-${opts.resolution}-${opts.fps}fps.mp4` });
          setStatus('Ready.');
          setBusy(false);
          return;
        } else {
          setError(`Render failed (${run.conclusion}). Open the run on GitHub for the log: ${run.html_url}`);
          setBusy(false);
          return;
        }
      } catch (e) {
        setStatus(`Waiting… (${(e as Error).message})`);
      }
      poll.current = setTimeout(tick, 10000);
    };
    tick();
  };

  const start = async () => {
    setError('');
    setVideo(null);
    setBusy(true);
    try {
      const info = await checkAccess(gh);
      setRepoInfo(info);
      const jobId = await submitJob(gh, doc, opts, setStatus);
      const rec = { jobId, docId: doc.id, name: doc.name, createdAt: Date.now(), opts };
      await idb.put('settings', { key: `job:${jobId}`, value: rec });
      setJobs((j) => [rec, ...j]);
      watch(jobId, Date.now());
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };

  const share = async () => {
    if (!video) return;
    const file = new File([video.blob], video.name, { type: 'video/mp4' });
    if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], title: video.name }).catch(() => undefined);
    else {
      const a = document.createElement('a');
      a.href = video.url;
      a.download = video.name;
      a.click();
    }
  };

  const nAssets = referencedAssets(doc).length;
  const promoFields = tpl.fields.filter((f) => f.path.startsWith('promotion.') || f.path === 'claimsBogoGuaranteed');
  const promoCtx: Ctx = { value: doc.props, defaults: defaultPropsFor(doc), set: (path, v, key) => update((d) => ({ ...d, props: setPath(d.props, path, v) }), key ?? path), lib };
  return (
    <div>
      <Section title="Export settings">
        <Row label="Resolution"><Segmented value={opts.resolution} onChange={(v) => setOpts({ ...opts, resolution: v })} options={[{ value: '720p', label: '720p' }, { value: '1080p', label: '1080p' }]} /></Row>
        <Row label="Frame rate"><Segmented value={opts.fps} onChange={(v) => setOpts({ ...opts, fps: v })} options={[{ value: 30, label: '30 fps' }, { value: 60, label: '60 fps' }]} /></Row>
        <Row label="Quality"><Segmented value={opts.quality} onChange={(v) => setOpts({ ...opts, quality: v })} options={[{ value: 'standard', label: 'Standard' }, { value: 'high', label: 'High' }, { value: 'maximum', label: 'Maximum' }]} /></Row>
        <small className="ed-muted">MP4 · H.264 + AAC 320 kbps · 9:16 · always rendered at full visual quality (the preview quality setting never affects exports). Includes {nAssets} uploaded file{nAssets === 1 ? '' : 's'}.</small>
      </Section>

      {promoFields.length > 0 && (
        <Section title="Promotion & terms">
          <small className="ed-muted">Official details for this promotion. Nothing here is invented by the studio: fill in only approved wording. Keep the status on Draft until the live website rewards and official terms match the ad.</small>
          {promoFields.map((f) => (
            <FieldControl key={f.path} field={f} ctx={promoCtx} />
          ))}
        </Section>
      )}

      {issues.length > 0 && (
        <Section title="Promotion checks">
          {issues.map((i, k) => (
            <Notice key={k} tone={i.level === 'error' ? 'error' : 'warn'}>{i.message}</Notice>
          ))}
        </Section>
      )}

      <Section title="Render" right={<button className="ed-mini" onClick={() => setShowSetup((s) => !s)}>{showSetup ? 'Hide setup' : 'Setup'}</button>}>
        {showSetup && (
          <div className="ed-group">
            <Notice>
              Exports render on <b>your</b> GitHub Actions. Create a <b>fine-grained token</b> (GitHub → Settings → Developer settings → Fine-grained tokens) limited to this repository with <b>Contents: Read &amp; write</b> and <b>Actions: Read &amp; write</b>. It is stored only on this device.
            </Notice>
            <Row label="Repository" stack><input className="ed-input" value={gh.repo} onChange={(e) => setGh({ ...gh, repo: e.target.value.trim() })} placeholder="owner/repo" /></Row>
            <Row label="Workflow branch" stack><input className="ed-input" value={gh.ref} onChange={(e) => setGh({ ...gh, ref: e.target.value.trim() })} placeholder="main" /></Row>
            <Row label="Token" stack><input className="ed-input" type="password" autoComplete="off" value={gh.token} onChange={(e) => setGh({ ...gh, token: e.target.value.trim() })} placeholder="github_pat_…" /></Row>
            <span className="ed-actions">
              <Btn tone="primary" onClick={async () => { await setSetting('github', gh); setError(''); try { const r = await checkAccess(gh); setRepoInfo(r); setStatus(`Connected to ${r.full_name}${r.private ? ' (private)' : ''}.`); setShowSetup(false); } catch (e) { setError((e as Error).message); } }}>Save &amp; test</Btn>
              <ConfirmBtn tone="ghost" onConfirm={async () => { const g = { ...gh, token: '' }; setGh(g); await setSetting('github', g); }}>Forget token</ConfirmBtn>
            </span>
          </div>
        )}
        {repoInfo && !repoInfo.private && (
          <Notice tone="warn">This repository is <b>public</b>: exported projects (copy and uploaded images) are committed to its <code>render-jobs</code> branch and are publicly visible. Make the repository private before exporting unreleased promotions.</Notice>
        )}
        <Btn tone="primary" className="ed-big" disabled={busy || !gh.token || errors.length > 0} onClick={start}>
          {busy ? 'Exporting…' : 'EXPORT VIDEO'}
        </Btn>
        {!gh.token && <small className="ed-muted">Add a GitHub token in Setup to enable exports.</small>}
        {errors.length > 0 && <small className="ed-muted">Fix the errors above before exporting.</small>}
        {status && <Notice tone={video ? 'ok' : 'info'}>{status}</Notice>}
        {error && <Notice tone="error">{error}</Notice>}
        {video && (
          <div className="ed-video">
            <video src={video.url} controls playsInline style={{ width: '100%', borderRadius: 12 }} />
            <span className="ed-actions">
              <Btn tone="primary" onClick={share}>Save / share MP4</Btn>
              <a className="ed-btn" href={video.url} download={video.name}>Download</a>
            </span>
          </div>
        )}
      </Section>

      {jobs.length > 0 && (
        <Section title="Previous exports">
          {jobs.slice(0, 8).map((j) => (
            <div className="ed-list-row" key={j.jobId}>
              <span>{new Date(j.createdAt).toLocaleString()} · {j.opts.resolution} {j.opts.fps}fps {j.opts.quality}</span>
              <Btn disabled={busy || !gh.token} onClick={() => { setBusy(true); setError(''); watch(j.jobId, j.createdAt); }}>Get</Btn>
            </div>
          ))}
        </Section>
      )}
    </div>
  );
};
