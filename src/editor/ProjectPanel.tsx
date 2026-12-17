import React, { useEffect, useState } from 'react';
import type { AdDocument } from '../engine/document';
import { defaultPropsFor, defaultScenes, uid } from '../engine/document';
import type { AdTemplate } from '../engine/templates';
import { idb, type Preset, type StoredAsset, type Version } from './storage';
import { referencedAssets } from './github';
import { Btn, ConfirmBtn, FileButton, Notice, Row, Section } from './ui';

/** Project management: rename, versions, presets, reset, duplicate, delete, import / export. */
export const ProjectPanel: React.FC<{
  doc: AdDocument;
  tpl: AdTemplate;
  update: (fn: (d: AdDocument) => AdDocument, key?: string) => void;
  onDuplicate: (d: AdDocument) => void;
  onDelete: () => void;
  onImported: (d: AdDocument) => void;
  reloadAssets: () => void;
}> = ({ doc, tpl, update, onDuplicate, onDelete, onImported, reloadAssets }) => {
  const [versions, setVersions] = useState<Version[]>([]);
  const [presets, setPresets] = useState<Preset[]>([]);
  const [label, setLabel] = useState('');
  const [presetName, setPresetName] = useState('');
  const [msg, setMsg] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null);

  const load = async () => {
    setVersions((await idb.versionsOf(doc.id)).sort((a, b) => b.createdAt - a.createdAt));
    setPresets((await idb.all<Preset>('presets')).filter((p) => p.kind === 'project' && p.templateId === doc.templateId));
  };
  useEffect(() => {
    load();
  }, [doc.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const saveVersion = async () => {
    const v: Version = { id: uid(), docId: doc.id, label: label.trim() || `Version ${versions.length + 1}`, createdAt: Date.now(), doc: structuredClone(doc) };
    await idb.put('versions', v);
    setLabel('');
    setMsg({ tone: 'ok', text: `Saved “${v.label}”.` });
    load();
  };

  const exportJson = async () => {
    const assets: Record<string, { name: string; type: string; data: string }> = {};
    for (const id of referencedAssets(doc)) {
      const a = await idb.get<StoredAsset>('assets', id);
      if (a) assets[id] = { name: a.name, type: a.type, data: await blobToDataUrl(a.blob) };
    }
    const blob = new Blob([JSON.stringify({ format: 'zythex-motion-project', version: 1, doc, assets }, null, 2)], { type: 'application/json' });
    const file = new File([blob], `${doc.name.replace(/[^\w-]+/g, '-')}.zythex.json`, { type: 'application/json' });
    if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file] }).catch(() => undefined);
    else {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = file.name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    }
  };

  const importJson = async (f: File) => {
    try {
      const data = JSON.parse(await f.text());
      if (data?.format !== 'zythex-motion-project' || !data.doc?.templateId) throw new Error('Not a Zythex Motion project file.');
      for (const [id, a] of Object.entries<{ name: string; type: string; data: string }>(data.assets ?? {})) {
        const blob = await (await fetch(a.data)).blob();
        await idb.put('assets', { id, name: a.name, type: a.type, size: blob.size, blob, createdAt: Date.now() } satisfies StoredAsset);
      }
      reloadAssets();
      const d: AdDocument = { ...data.doc, id: uid(), protected: false, name: `${data.doc.name} (imported)`, createdAt: Date.now(), updatedAt: Date.now() };
      await idb.put('docs', d);
      onImported(d);
    } catch (e) {
      setMsg({ tone: 'error', text: (e as Error).message });
    }
  };

  return (
    <div>
      {msg && <Notice tone={msg.tone}>{msg.text}</Notice>}
      <Section title="Project">
        <Row label="Name" stack><input className="ed-input" value={doc.name} onChange={(e) => update((d) => ({ ...d, name: e.target.value }), 'rename')} /></Row>
        <small className="ed-muted">Template: {tpl.number} — {tpl.title}{doc.protected ? ' · original (protected from deletion)' : ''} · autosaved on this device</small>
        <span className="ed-actions wrap">
          <Btn onClick={() => onDuplicate(doc)}>Duplicate</Btn>
          <ConfirmBtn tone="ghost" onConfirm={() => update((d) => ({ ...d, props: structuredClone(defaultPropsFor(d)), scenes: defaultScenes(tpl), tuning: {}, textStyles: {}, audio: { tracks: {}, musicEnabled: true } }), 'reset')}>Reset to original</ConfirmBtn>
          {!doc.protected && <ConfirmBtn onConfirm={onDelete} confirmLabel="Tap again to delete">Delete project</ConfirmBtn>}
        </span>
      </Section>

      <Section title="Versions">
        <Row label="Save as version" stack>
          <span className="ed-inline">
            <input className="ed-input" placeholder="Label (optional)" value={label} onChange={(e) => setLabel(e.target.value)} />
            <Btn tone="primary" onClick={saveVersion}>Save</Btn>
          </span>
        </Row>
        {versions.map((v) => (
          <div className="ed-list-row" key={v.id}>
            <span>{v.label}<small> · {new Date(v.createdAt).toLocaleString()}</small></span>
            <span className="ed-actions">
              <ConfirmBtn tone="ghost" confirmLabel="Restore?" onConfirm={() => update(() => ({ ...structuredClone(v.doc), id: doc.id, name: doc.name, protected: doc.protected }), 'restore')}>Restore</ConfirmBtn>
              <ConfirmBtn onConfirm={async () => { await idb.del('versions', v.id); load(); }}>Delete</ConfirmBtn>
            </span>
          </div>
        ))}
        {!versions.length && <small className="ed-muted">No saved versions yet. Restoring a version can be undone.</small>}
      </Section>

      <Section title="Project presets">
        <Row label="Save look as preset (motion, styles, audio, timing)" stack>
          <span className="ed-inline">
            <input className="ed-input" placeholder="Preset name" value={presetName} onChange={(e) => setPresetName(e.target.value)} />
            <Btn onClick={async () => { await idb.put('presets', { id: uid(), name: presetName.trim() || `Preset ${presets.length + 1}`, kind: 'project', templateId: doc.templateId, createdAt: Date.now(), data: { tuning: doc.tuning, textStyles: doc.textStyles, audio: doc.audio, scenes: doc.scenes } } satisfies Preset); setPresetName(''); load(); }}>Save</Btn>
          </span>
        </Row>
        {presets.map((p) => (
          <div className="ed-list-row" key={p.id}>
            <span>{p.name}</span>
            <span className="ed-actions">
              <Btn onClick={() => update((d) => ({ ...d, ...(p.data as Partial<AdDocument>) }), 'preset')}>Apply</Btn>
              <ConfirmBtn onConfirm={async () => { await idb.del('presets', p.id); load(); }}>Delete</ConfirmBtn>
            </span>
          </div>
        ))}
      </Section>

      <Section title="Import / export">
        <span className="ed-actions wrap">
          <Btn onClick={exportJson}>Export project file</Btn>
          <FileButton accept="application/json,.json" onFile={importJson}>Import project file…</FileButton>
        </span>
        <small className="ed-muted">Project files include the copy, settings and every uploaded image or sound the project uses — use them to move a project to another device.</small>
      </Section>
    </div>
  );
};

const blobToDataUrl = (b: Blob) =>
  new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(r.error);
    r.readAsDataURL(b);
  });
