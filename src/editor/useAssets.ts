import { useCallback, useEffect, useState } from 'react';
import { idb, type StoredAsset } from './storage';
import { uid } from '../engine/document';

export const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml', 'image/gif'];
export const AUDIO_TYPES = ['audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/x-wav', 'audio/wave', 'audio/mp4', 'audio/x-m4a', 'audio/aac'];
const MAX_BYTES = 25 * 1024 * 1024;

/** Shared asset library: uploads are stored as Blobs in IndexedDB; URLs are display-only. */
export function useAssets() {
  const [assets, setAssets] = useState<StoredAsset[]>([]);
  const [urls, setUrls] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    const all = (await idb.all<StoredAsset>('assets')).sort((a, b) => b.createdAt - a.createdAt);
    setAssets(all);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const map: Record<string, string> = {};
    for (const a of assets) map[a.id] = URL.createObjectURL(a.blob);
    setUrls(map);
    return () => Object.values(map).forEach((u) => URL.revokeObjectURL(u));
  }, [assets]);

  const add = useCallback(
    async (file: File, kind: 'image' | 'audio'): Promise<string> => {
      const okType = kind === 'image' ? IMAGE_TYPES.includes(file.type) || /\.(png|jpe?g|webp|svg|gif)$/i.test(file.name) : AUDIO_TYPES.includes(file.type) || /\.(mp3|wav|m4a|aac)$/i.test(file.name);
      if (!okType) throw new Error(kind === 'image' ? 'Use a PNG, JPG, WebP, SVG or GIF image.' : 'Use an MP3, WAV, M4A or AAC file.');
      if (file.size > MAX_BYTES) throw new Error('File is larger than 25 MB.');
      const a: StoredAsset = { id: uid(), name: file.name, type: file.type || (kind === 'image' ? 'image/png' : 'audio/mpeg'), size: file.size, blob: file.slice(0, file.size, file.type), createdAt: Date.now(), tags: [kind] };
      await idb.put('assets', a);
      await load();
      return a.id;
    },
    [load],
  );

  const remove = useCallback(
    async (id: string) => {
      await idb.del('assets', id);
      await load();
    },
    [load],
  );

  const rename = useCallback(
    async (id: string, name: string) => {
      const a = assets.find((x) => x.id === id);
      if (!a) return;
      await idb.put('assets', { ...a, name });
      await load();
    },
    [assets, load],
  );

  return { assets, urls, add, remove, rename, reload: load };
}

export type AssetLib = ReturnType<typeof useAssets>;

/** Display URL for a prop value (asset:<id> or public path). */
export function displaySrc(v: string | null | undefined, urls: Record<string, string>): string | null {
  if (!v) return null;
  if (v.startsWith('asset:')) return urls[v.slice(6)] ?? null;
  if (/^(https?:|data:|blob:)/.test(v)) return v;
  return '/' + v.replace(/^\//, '');
}
