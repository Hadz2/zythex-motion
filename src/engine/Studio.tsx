import React, { useMemo } from 'react';
import { AbsoluteFill, Sequence, useCurrentFrame, useVideoConfig, type CalculateMetadataFunction } from 'remotion';
import { AudioManager, type SoundEvent } from '../components/AudioManager';
import type { AudioMix, TrackSetting } from '../config/audio';
import { setAssetMap } from '../utils/assets';
import type { AdId } from '../compositions/registry';
import { DEFAULT_TUNING, TuningProvider, type Tuning } from './tuning';
import { QualityCtx, type PreviewQuality } from './quality';
import { TextStyleProvider, type TextStyles } from './textStyle';
import { templateById } from './templates';
import { buildTimeline, sourceFrame, type SceneEntry, type Segment } from './document';

/**
 * The "Studio" composition renders ANY template with a project's edits:
 * scene durations / order / enable / duplicate (time-remapped), motion
 * tuning, text styles, per-track audio, uploaded assets and 30 or 60 fps.
 * The preview Player and the server-side export both use exactly this.
 */
export type StudioProps = {
  templateId: AdId;
  props: Record<string, unknown>;
  scenes: SceneEntry[];
  tuning: Partial<Tuning>;
  textStyles: TextStyles;
  tracks: Record<string, TrackSetting>;
  musicEnabled: boolean;
  /** asset id → URL/path (blob: URLs in the preview, staged files in renders). */
  assets: Record<string, string>;
  fps: 30 | 60;
  /** Preview-only quality reduction; exports always use 'full'. */
  quality?: PreviewQuality;
};

export function remapEvents(events: SoundEvent[], segments: Segment[], fps: number, musicEnabled: boolean): SoundEvent[] {
  const out: SoundEvent[] = [];
  const k = fps / 60;
  for (const e of events) {
    if (e.bus === 'music') {
      if (musicEnabled && segments.length) out.push({ ...e, frame: 0, length: e.length ? Math.round(e.length * k) : undefined, fadeOut: e.fadeOut ? Math.round(e.fadeOut * k) : undefined });
      continue;
    }
    for (const s of segments) {
      if (s.entry.muted || e.frame < s.scene.start || e.frame >= s.scene.end) continue;
      const sceneLen = s.scene.end - s.scene.start;
      const at60 = s.outStart + ((e.frame - s.scene.start) * s.len) / sceneLen;
      out.push({ ...e, frame: Math.round(at60 * k), length: e.length ? Math.round(e.length * k) : undefined, fadeOut: e.fadeOut ? Math.round(e.fadeOut * k) : undefined });
    }
  }
  return out;
}

export const Studio: React.FC<StudioProps> = (sp) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = templateById(sp.templateId);
  setAssetMap(sp.assets ?? {});
  const tuning = useMemo(() => ({ ...DEFAULT_TUNING, ...sp.tuning }), [sp.tuning]);
  const { segments, total } = useMemo(() => buildTimeline(t, sp.scenes), [t, sp.scenes]);
  const events = useMemo(
    () => remapEvents(t.soundEvents(sp.props, tuning), segments, fps, sp.musicEnabled),
    [t, sp.props, tuning, segments, fps, sp.musicEnabled],
  );
  const mix = { ...(sp.props.audio as AudioMix), tracks: sp.tracks };
  const { src } = sourceFrame(segments, (frame * 60) / fps);
  const Comp = t.component;
  if (!total) return <AbsoluteFill style={{ background: '#021B1D' }} />;
  return (
    <QualityCtx.Provider value={sp.quality ?? 'full'}>
      <TuningProvider tuning={sp.tuning}>
        <TextStyleProvider styles={sp.textStyles}>
          {/* Time remap: a Sequence offset so the template sees `src` as its current frame.
              (<Freeze> clamps to this composition's length, which can be shorter than the source.) */}
          <Sequence from={frame - src} layout="none" name="Template">
            <Comp {...sp.props} __externalAudio />
          </Sequence>
          <AudioManager events={events} mix={mix} />
        </TextStyleProvider>
      </TuningProvider>
    </QualityCtx.Provider>
  );
};

export const studioDuration = (sp: Pick<StudioProps, 'templateId' | 'scenes' | 'fps'>) => {
  const { total } = buildTimeline(templateById(sp.templateId), sp.scenes);
  return Math.max(1, Math.round((total * sp.fps) / 60));
};

export const calculateStudioMetadata: CalculateMetadataFunction<StudioProps> = ({ props }) => ({
  durationInFrames: studioDuration(props),
  fps: props.fps,
});

/** Studio props for a document (used by the dashboard and the render workflow). */
export function studioPropsFor(doc: { templateId: AdId; props: Record<string, unknown>; scenes: SceneEntry[]; tuning: Partial<Tuning>; textStyles: TextStyles; audio: { tracks: Record<string, TrackSetting>; musicEnabled: boolean } }, extra: { assets?: Record<string, string>; fps?: 30 | 60; quality?: PreviewQuality } = {}): StudioProps {
  return {
    templateId: doc.templateId,
    props: doc.props,
    scenes: doc.scenes,
    tuning: doc.tuning,
    textStyles: doc.textStyles,
    tracks: doc.audio.tracks,
    musicEnabled: doc.audio.musicEnabled,
    assets: extra.assets ?? {},
    fps: extra.fps ?? 60,
    quality: extra.quality ?? 'full',
  };
}
