import type { AdId } from '../compositions/registry';
import type { TrackSetting } from '../config/audio';
import type { Tuning } from './tuning';
import type { TextStyles } from './textStyle';
import { templateById, type AdTemplate, type SceneDef } from './templates';
import { variationById } from './variations';

/** One entry of a project's scene list. Durations are in frames @ 60 fps. */
export type SceneEntry = { uid: string; sceneId: string; duration: number; enabled: boolean; muted: boolean };

/** A saved, editable advertisement (stored in IndexedDB). */
export type AdDocument = {
  id: string;
  name: string;
  templateId: AdId;
  /** Original templates cannot be deleted (only duplicated / reset). */
  protected: boolean;
  /** Preset variation this project starts from (its copy is what "Reset" restores). */
  variant?: string;
  createdAt: number;
  updatedAt: number;
  props: Record<string, unknown>;
  scenes: SceneEntry[];
  tuning: Partial<Tuning>;
  textStyles: TextStyles;
  audio: { tracks: Record<string, TrackSetting>; musicEnabled: boolean };
};

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

export const defaultScenes = (t: AdTemplate): SceneEntry[] =>
  t.scenes.map((s) => ({ uid: `${s.id}-0`, sceneId: s.id, duration: s.end - s.start, enabled: true, muted: false }));

export function newDocument(templateId: AdId, opts: Partial<AdDocument> = {}): AdDocument {
  const t = templateById(templateId);
  const now = Date.now();
  return {
    id: opts.id ?? uid(),
    name: opts.name ?? t.title,
    templateId,
    protected: opts.protected ?? false,
    createdAt: now,
    updatedAt: now,
    props: structuredClone(variationById(opts.variant)?.props ?? t.defaultProps),
    scenes: defaultScenes(t),
    tuning: {},
    textStyles: {},
    audio: { tracks: {}, musicEnabled: true },
    ...opts,
  };
}

/** The props a project resets to: its variation's copy, else the template defaults. */
export const defaultPropsFor = (d: Pick<AdDocument, 'templateId' | 'variant'>) => variationById(d.variant)?.props ?? templateById(d.templateId).defaultProps;

export type Segment = { entry: SceneEntry; scene: SceneDef; outStart: number; len: number };

/** Output timeline (frames @ 60) built from the enabled scene entries. */
export function buildTimeline(t: AdTemplate, scenes: SceneEntry[]): { segments: Segment[]; total: number } {
  const segments: Segment[] = [];
  let at = 0;
  for (const entry of scenes) {
    if (!entry.enabled) continue;
    const scene = t.scenes.find((s) => s.id === entry.sceneId);
    if (!scene) continue;
    const len = Math.max(6, Math.round(entry.duration));
    segments.push({ entry, scene, outStart: at, len });
    at += len;
  }
  return { segments, total: at };
}

/** Output frame (any fps) → source frame of the template (fractional allowed). */
export function sourceFrame(segments: Segment[], outFrame60: number): { src: number; seg: Segment | null } {
  if (!segments.length) return { src: 0, seg: null };
  let seg = segments[segments.length - 1];
  for (const s of segments) if (outFrame60 < s.outStart + s.len) { seg = s; break; }
  const local = Math.min(seg.len, Math.max(0, outFrame60 - seg.outStart));
  const sceneLen = seg.scene.end - seg.scene.start;
  const src = seg.len === sceneLen ? seg.scene.start + local : seg.scene.start + (local * sceneLen) / seg.len;
  return { src: Math.min(seg.scene.end - 0.001, src), seg };
}

/** Is the document identical in timing to the original template? */
export const isIdentityTimeline = (t: AdTemplate, scenes: SceneEntry[]) =>
  scenes.length === t.scenes.length && scenes.every((e, i) => e.enabled && e.sceneId === t.scenes[i].id && e.duration === t.scenes[i].end - t.scenes[i].start);
