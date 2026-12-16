/**
 * Persistent on-device storage (IndexedDB). Projects, versions, uploaded
 * assets (as Blobs), presets and settings survive reloads and app restarts.
 * Object URLs are only created for display and are always rebuilt from the
 * stored Blobs.
 */
import type { AdDocument } from '../engine/document';

export type StoredAsset = { id: string; name: string; type: string; size: number; blob: Blob; createdAt: number; tags?: string[] };
export type Version = { id: string; docId: string; label: string; createdAt: number; doc: AdDocument };
export type Preset = { id: string; name: string; kind: 'brand' | 'project'; templateId?: string; createdAt: number; data: unknown };

const DB_NAME = 'zythex-studio';
const DB_VERSION = 1;
const STORES = ['docs', 'versions', 'assets', 'presets', 'settings'] as const;
type StoreName = (typeof STORES)[number];

let dbp: Promise<IDBDatabase> | null = null;
function db(): Promise<IDBDatabase> {
  if (dbp) return dbp;
  dbp = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const d = req.result;
      for (const s of STORES) {
        if (!d.objectStoreNames.contains(s)) {
          const os = d.createObjectStore(s, { keyPath: s === 'settings' ? 'key' : 'id' });
          if (s === 'versions') os.createIndex('docId', 'docId');
        }
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbp;
}

function run<T>(store: StoreName, mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T> | void): Promise<T> {
  return db().then(
    (d) =>
      new Promise<T>((resolve, reject) => {
        const tx = d.transaction(store, mode);
        const req = fn(tx.objectStore(store));
        tx.oncomplete = () => resolve(req ? (req.result as T) : (undefined as T));
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
      }),
  );
}

export const idb = {
  all: <T>(store: StoreName) => run<T[]>(store, 'readonly', (s) => s.getAll() as IDBRequest<T[]>),
  get: <T>(store: StoreName, key: string) => run<T | undefined>(store, 'readonly', (s) => s.get(key) as IDBRequest<T | undefined>),
  put: <T>(store: StoreName, value: T) => run<IDBValidKey>(store, 'readwrite', (s) => s.put(value)),
  del: (store: StoreName, key: string) => run<undefined>(store, 'readwrite', (s) => s.delete(key) as IDBRequest<undefined>),
  versionsOf: (docId: string) =>
    run<Version[]>('versions', 'readonly', (s) => s.index('docId').getAll(docId) as IDBRequest<Version[]>),
};

export async function getSetting<T>(key: string, fallback: T): Promise<T> {
  const row = await idb.get<{ key: string; value: T }>('settings', key);
  return row ? row.value : fallback;
}
export const setSetting = <T>(key: string, value: T) => idb.put('settings', { key, value });

/** Ask the browser to keep our data (helps Safari keep IndexedDB long-term). */
export async function requestPersistence() {
  try {
    if (navigator.storage?.persist && !(await navigator.storage.persisted())) await navigator.storage.persist();
  } catch {
    /* optional */
  }
}
