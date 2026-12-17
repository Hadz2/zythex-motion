import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Thumbnail } from '@remotion/player';
import { TEMPLATES, templateById } from '../engine/templates';
import { VARIATIONS, variationById } from '../engine/variations';
import { buildTimeline, newDocument, uid, type AdDocument } from '../engine/document';
import { Studio, studioDuration, studioPropsFor } from '../engine/Studio';
import type { PreviewQuality } from '../engine/quality';
import type { AdId } from '../compositions/registry';
import { getSetting, idb, requestPersistence, setSetting, type Preset } from './storage';
import { useAssets, type AssetLib } from './useAssets';
import { useHistory } from './useHistory';
import { Stage, type StageHandle } from './Stage';
import { AnimationEditor, AssetManager, AudioEditor, SceneEditor, TextEditor } from './panels';
import { ProjectPanel } from './ProjectPanel';
import { ExportPanel } from './ExportPanel';
import { Icon } from './Icons';

const ORIGINAL = (id: AdId) => `original-${id}`;
const OFFICIAL_LOGO = '/brand/logos/zythex-white.svg';

type BrandPresets = { list: Preset[]; save: (name: string, data: unknown) => void; remove: (id: string) => void };

function useBrandPresets(): BrandPresets {
  const [list, setList] = useState<Preset[]>([]);
  const load = useCallback(async () => setList((await idb.all<Preset>('presets')).filter((p) => p.kind === 'brand').sort((a, b) => b.createdAt - a.createdAt)), []);
  useEffect(() => {
    load();
  }, [load]);
  return {
    list,
    save: (name, data) => idb.put('presets', { id: uid(), name, kind: 'brand', createdAt: Date.now(), data } satisfies Preset).then(load),
    remove: (id) => idb.del('presets', id).then(load),
  };
}

/** Protected originals in library order: each template followed by its preset variations. */
const ORIGINALS = TEMPLATES.flatMap((t) => [
  { id: ORIGINAL(t.id), templateId: t.id, name: t.title, variant: undefined as string | undefined },
  ...VARIATIONS.filter((v) => v.templateId === t.id).map((v) => ({ id: `original-${v.id}`, templateId: t.id, name: v.title, variant: v.id })),
]);

/** Make sure the protected original projects exist. */
async function loadDocs(): Promise<AdDocument[]> {
  const docs = await idb.all<AdDocument>('docs');
  for (const o of ORIGINALS) {
    if (!docs.some((d) => d.id === o.id)) {
      const d = newDocument(o.templateId, { id: o.id, name: o.name, protected: true, variant: o.variant });
      await idb.put('docs', d);
      docs.push(d);
    }
  }
  return docs;
}

export const App: React.FC = () => {
  const lib = useAssets();
  const brandPresets = useBrandPresets();
  const [docs, setDocs] = useState<AdDocument[] | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [quality, setQuality] = useState<PreviewQuality>('full');
  const [error, setError] = useState('');

  const refresh = useCallback(async () => setDocs(await loadDocs()), []);

  useEffect(() => {
    requestPersistence();
    (async () => {
      try {
        const all = await loadDocs();
        setDocs(all);
        setQuality(await getSetting<PreviewQuality>('quality', 'full'));
        const last = await getSetting<string | null>('lastOpen', null);
        const hash = location.hash.slice(1);
        const want = hash || last;
        if (want && all.some((d) => d.id === want)) setOpenId(want);
      } catch (e) {
        setError(`Storage is unavailable in this browser (${(e as Error).message}). Private browsing can block IndexedDB.`);
      }
    })();
  }, []);

  const open = useCallback((id: string | null) => {
    setOpenId(id);
    setSetting('lastOpen', id);
    history.replaceState(null, '', id ? `#${id}` : location.pathname);
  }, []);

  const duplicate = useCallback(
    async (d: AdDocument) => {
      const now = Date.now();
      const copy: AdDocument = { ...structuredClone(d), id: uid(), name: `${d.name} copy`, protected: false, createdAt: now, updatedAt: now };
      await idb.put('docs', copy);
      await refresh();
      open(copy.id);
    },
    [open, refresh],
  );

  const remove = useCallback(
    async (d: AdDocument) => {
      if (d.protected) return;
      await idb.del('docs', d.id);
      for (const v of await idb.versionsOf(d.id)) await idb.del('versions', v.id);
      await refresh();
      open(null);
    },
    [open, refresh],
  );

  const doc = docs?.find((d) => d.id === openId) ?? null;

  if (error) return <div className="ed-app"><p className="ed-notice error">{error}</p></div>;
  if (!docs) return <div className="ed-app"><p className="ed-muted center">Loading…</p></div>;

  return doc ? (
    <Editor
      key={doc.id}
      initial={doc}
      lib={lib}
      quality={quality}
      setQuality={(q) => {
        setQuality(q);
        setSetting('quality', q);
      }}
      brandPresets={brandPresets}
      onBack={async () => {
        await refresh();
        open(null);
      }}
      onDuplicate={duplicate}
      onDelete={remove}
      onImported={async (d) => {
        await refresh();
        open(d.id);
      }}
    />
  ) : (
    <Library docs={docs} lib={lib} onOpen={open} onDuplicate={duplicate} />
  );
};

// ───────────────────────────────────────────── LIBRARY
const Library: React.FC<{ docs: AdDocument[]; lib: AssetLib; onOpen: (id: string) => void; onDuplicate: (d: AdDocument) => void }> = ({ docs, lib, onOpen, onDuplicate }) => {
  const originals = ORIGINALS.map((o) => docs.find((d) => d.id === o.id)!).filter(Boolean);
  const mine = docs.filter((d) => !d.protected).sort((a, b) => b.updatedAt - a.updatedAt);
  return (
    <div className="ed-app">
      <header className="ed-top">
        <div className="ed-brand">
          <img src={OFFICIAL_LOGO} alt="Zythex Labs" height={22} />
          <span>Motion Studio</span>
        </div>
      </header>
      <h2 className="ed-h">Advertisements</h2>
      <p className="ed-muted small">Originals are protected: edits to them can always be reset, and they cannot be deleted. Duplicate one to make a variation. <b>MP4</b> downloads the original as designed; export edited versions from Edit → Export.</p>
      <div className="ed-cards">
        {originals.map((d) => (
          <ProjectCard key={d.id} doc={d} lib={lib} onOpen={() => onOpen(d.id)} onDuplicate={() => onDuplicate(d)} />
        ))}
      </div>
      <h2 className="ed-h">My projects</h2>
      {mine.length ? (
        <div className="ed-cards">
          {mine.map((d) => (
            <ProjectCard key={d.id} doc={d} lib={lib} onOpen={() => onOpen(d.id)} onDuplicate={() => onDuplicate(d)} />
          ))}
        </div>
      ) : (
        <p className="ed-muted small">No projects yet. Tap “Duplicate” on an advertisement above, or open one and choose Project → Duplicate.</p>
      )}
    </div>
  );
};

const ProjectCard: React.FC<{ doc: AdDocument; lib: AssetLib; onOpen: () => void; onDuplicate: () => void }> = ({ doc, lib, onOpen, onDuplicate }) => {
  const t = templateById(doc.templateId);
  const v = variationById(doc.variant);
  const sp = useMemo(() => studioPropsFor(doc, { assets: lib.urls, quality: 'balanced' }), [doc, lib.urls]);
  const dur = studioDuration(sp);
  const poster = { TheVault: 0.72, Checkout: 0.5, LaunchCase: 0.74 }[doc.templateId] ?? 0.5;
  return (
    <article className="ed-card" data-testid={`card-${doc.id}`}>
      <button className="ed-card-thumb" onClick={onOpen} aria-label={`Open ${doc.name}`}>
        <Thumbnail component={Studio} inputProps={sp} compositionWidth={1080} compositionHeight={1920} durationInFrames={Math.max(1, dur)} fps={60} frameToDisplay={Math.floor(dur * poster)} style={{ width: '100%', height: '100%' }} />
      </button>
      <div className="ed-card-meta">
        <small>
          {v?.number ?? t.number} · {v?.title ?? t.title} {doc.protected && <span className="ed-badge"><Icon name="lock" size={11} /> Original</span>}
        </small>
        <strong>{doc.name}</strong>
        <small className="ed-muted">{(dur / 60).toFixed(1)}s · edited {new Date(doc.updatedAt).toLocaleDateString()}</small>
        <span className="ed-actions">
          <button className="ed-btn primary" onClick={onOpen}>Edit</button>
          <button className="ed-btn" onClick={onDuplicate}>Duplicate</button>
          {doc.protected && (
            <a className="ed-btn" href={`/${v?.renderFile ?? t.renderFile}`} download title="The original advertisement as designed. Edited versions are exported from Edit → Export.">
              <Icon name="download" size={16} /> MP4
            </a>
          )}
        </span>
      </div>
    </article>
  );
};

// ───────────────────────────────────────────── EDITOR
const TABS = ['Text', 'Assets', 'Scenes', 'Motion', 'Audio', 'Project', 'Export'] as const;
type Tab = (typeof TABS)[number];

const Editor: React.FC<{
  initial: AdDocument;
  lib: AssetLib;
  quality: PreviewQuality;
  setQuality: (q: PreviewQuality) => void;
  brandPresets: BrandPresets;
  onBack: () => void;
  onDuplicate: (d: AdDocument) => void;
  onDelete: (d: AdDocument) => void;
  onImported: (d: AdDocument) => void;
}> = ({ initial, lib, quality, setQuality, brandPresets, onBack, onDuplicate, onDelete, onImported }) => {
  const { doc, update, undo, redo, canUndo, canRedo, saved, flush } = useHistory(initial);
  const tpl = templateById(doc.templateId);
  const [tab, setTab] = useState<Tab | null>(null);
  const stage = useRef<StageHandle>(null);
  const studio = useMemo(() => studioPropsFor(doc, { assets: lib.urls, quality }), [doc, lib.urls, quality]);
  const { segments, total } = useMemo(() => buildTimeline(tpl, doc.scenes), [tpl, doc.scenes]);
  const issues = useMemo(() => tpl.validate?.(doc.props) ?? [], [tpl, doc.props]);
  const errors = issues.filter((i) => i.level === 'error').length;
  const draft = doc.templateId === 'LaunchCase' && (doc.props.promotion as { status?: string } | undefined)?.status !== 'approved';

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== 'z') return;
      if ((e.target as HTMLElement)?.closest('input, textarea')) return;
      e.preventDefault();
      if (e.shiftKey) redo();
      else undo();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [undo, redo]);

  const seek = useCallback((f: number, play?: boolean) => stage.current?.seek(f, play), []);
  const panel = { doc, tpl, update, lib, seek };

  return (
    <div className={`ed-app editor ${tab ? 'editing' : ''} ${draft ? 'has-draft' : ''}`}>
      <header className="ed-top">
        <button className="ed-icon" onClick={() => flush().then(onBack)} aria-label="Back to projects">
          <Icon name="back" />
        </button>
        <div className="ed-title">
          <strong data-testid="doc-name">{doc.name || 'Untitled'}</strong>
          <small className={`ed-saved ${saved}`} data-testid="saved">
            {tpl.number} · {saved === 'saved' ? 'Saved' : saved === 'saving' ? 'Saving…' : 'Not saved'}
          </small>
        </div>
        <button className="ed-icon" onClick={undo} disabled={!canUndo} aria-label="Undo">
          <Icon name="undo" />
        </button>
        <button className="ed-icon" onClick={redo} disabled={!canRedo} aria-label="Redo">
          <Icon name="redo" />
        </button>
      </header>

      {draft && (
        <button className={`ed-draft ${errors ? 'error' : ''}`} onClick={() => setTab('Export')}>
          DRAFT · {errors ? `${errors} blocking issue${errors > 1 ? 's' : ''}` : 'not approved for publishing'} · review
        </button>
      )}

      <Stage ref={stage} studio={studio} duration={total} segments={segments} quality={quality} onQuality={setQuality} compact={!!tab} />

      {!tab ? (
        <button className="ed-edit-btn" onClick={() => setTab('Text')} data-testid="edit-ad">
          <Icon name="edit" /> EDIT AD
        </button>
      ) : (
        <section className="ed-sheet" aria-label="Editor">
          <nav className="ed-tabs" role="tablist">
            {TABS.map((t) => (
              <button key={t} role="tab" aria-selected={tab === t} className={tab === t ? 'active' : ''} onClick={() => setTab(t)}>
                {t}
              </button>
            ))}
            <button className="ed-tabs-close" onClick={() => setTab(null)} aria-label="Close editor">
              <Icon name="close" size={18} />
            </button>
          </nav>
          <div className="ed-sheet-body">
            {tab === 'Text' && <TextEditor {...panel} />}
            {tab === 'Assets' && <AssetManager {...panel} presets={brandPresets} />}
            {tab === 'Scenes' && <SceneEditor {...panel} assetUrls={lib.urls} />}
            {tab === 'Motion' && <AnimationEditor {...panel} />}
            {tab === 'Audio' && <AudioEditor {...panel} />}
            {tab === 'Project' && (
              <ProjectPanel doc={doc} tpl={tpl} update={update} onDuplicate={onDuplicate} onDelete={() => onDelete(doc)} onImported={onImported} reloadAssets={lib.reload} />
            )}
            {tab === 'Export' && <ExportPanel doc={doc} tpl={tpl} update={update} lib={lib} />}
          </div>
        </section>
      )}
    </div>
  );
};
