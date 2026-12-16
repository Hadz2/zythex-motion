import { useCallback, useEffect, useRef, useState } from 'react';
import type { AdDocument } from '../engine/document';
import { idb } from './storage';

const LIMIT = 150;
const COALESCE_MS = 700;

/**
 * Current project with undo / redo and autosave to IndexedDB. Rapid edits to
 * the same control (slider drags, typing) coalesce into a single undo step.
 */
export function useHistory(initial: AdDocument) {
  const [doc, setDoc] = useState(initial);
  const cur = useRef(initial);
  const past = useRef<AdDocument[]>([]);
  const future = useRef<AdDocument[]>([]);
  const last = useRef<{ key: string; t: number }>({ key: '', t: 0 });
  const [saved, setSaved] = useState<'saved' | 'saving' | 'error'>('saved');
  const first = useRef(true);
  const dirty = useRef(false);

  const save = useCallback(() => {
    dirty.current = false;
    return idb
      .put('docs', cur.current)
      .then(() => setSaved((v) => (dirty.current ? v : 'saved')))
      .catch(() => setSaved('error'));
  }, []);
  /** Write any pending change now (before leaving the editor). */
  const flush = useCallback(() => (dirty.current ? save() : Promise.resolve()), [save]);
  // never lose the last edit when the editor closes
  useEffect(() => () => void flush(), [flush]);

  const commit = (d: AdDocument) => {
    cur.current = d;
    setDoc(d);
  };

  // reset when switching projects
  useEffect(() => {
    cur.current = initial;
    setDoc(initial);
    past.current = [];
    future.current = [];
    last.current = { key: '', t: 0 };
    first.current = true;
  }, [initial.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // autosave (debounced); flush on page hide
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    setSaved('saving');
    dirty.current = true;
    const h = setTimeout(save, 400);
    const onHide = () => save();
    window.addEventListener('pagehide', onHide);
    return () => {
      clearTimeout(h);
      window.removeEventListener('pagehide', onHide);
    };
  }, [doc]);

  const update = useCallback((fn: (d: AdDocument) => AdDocument, key = 'edit') => {
    const before = cur.current;
    const next = { ...fn(before), updatedAt: Date.now() };
    const now = Date.now();
    const coalesce = key !== 'edit' && last.current.key === key && now - last.current.t < COALESCE_MS;
    if (!coalesce) {
      past.current.push(before);
      if (past.current.length > LIMIT) past.current.shift();
    }
    last.current = { key, t: now };
    future.current = [];
    commit(next);
  }, []);

  const undo = useCallback(() => {
    const prev = past.current.pop();
    if (!prev) return;
    future.current.push(cur.current);
    last.current = { key: '', t: 0 };
    commit(prev);
  }, []);

  const redo = useCallback(() => {
    const nxt = future.current.pop();
    if (!nxt) return;
    past.current.push(cur.current);
    last.current = { key: '', t: 0 };
    commit(nxt);
  }, []);

  return { doc, update, undo, redo, canUndo: past.current.length > 0, canRedo: future.current.length > 0, saved, flush };
}
