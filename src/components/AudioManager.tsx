import React from 'react';
import { Audio, Sequence, useVideoConfig } from 'remotion';
import { resolveAsset } from '../utils/assets';
import { SOUNDS, SOUND_SECONDS, SOUND_TRACK, type AudioMix, type SoundId } from '../config/audio';

export type SoundEvent = {
  /** Frame the sound starts on. */
  frame: number;
  sound: SoundId;
  /** 0–1 relative gain. */
  volume?: number;
  /** 'music' events follow the music fader, everything else the SFX fader. */
  bus?: 'sfx' | 'music';
  /** Optional fade-out at the end (frames). */
  fadeOut?: number;
  /** Optional hard cut length (frames); defaults to the file length. */
  length?: number;
  /** Track id — groups events for per-track volume / mute / timing / replacement. */
  track?: string;
};

/**
 * Frame-accurate audio scheduling. Every sound is a <Sequence> starting on
 * an exact frame, so the exported MP4 and the Player stay in sync.
 */
export const AudioManager: React.FC<{ events: SoundEvent[]; mix: AudioMix }> = ({ events, mix }) => {
  const { fps, durationInFrames } = useVideoConfig();
  if (mix.muted || mix.master <= 0) return null;
  return (
    <>
      {events.map((e, i) => {
        const id = e.track ?? SOUND_TRACK[e.sound];
        const tr = id ? mix.tracks?.[id] : undefined;
        if (tr?.muted) return null;
        const at = tr?.offsetMs ? Math.round(e.frame + (tr.offsetMs / 1000) * fps) : e.frame;
        if (at < 0) return null;
        const fileFrames = tr?.src ? durationInFrames : Math.ceil(SOUND_SECONDS[e.sound] * fps);
        const len = Math.max(1, Math.min(e.length ?? fileFrames, durationInFrames - at));
        if (at >= durationInFrames || len <= 0) return null;
        const bus = e.bus === 'music' ? mix.music : mix.sfx;
        const base = Math.max(0, Math.min(1, (e.volume ?? 1) * (tr?.volume ?? 1) * bus * mix.master));
        if (base <= 0.001) return null;
        const fade = e.fadeOut ?? 0;
        return (
          <Sequence key={`${e.sound}-${e.frame}-${i}`} from={at} durationInFrames={len} layout="none" name={`♪ ${e.track ?? e.sound}`}>
            <Audio
              src={tr?.src ? resolveAsset(tr.src) : resolveAsset(SOUNDS[e.sound])}
              volume={(f) => (fade > 0 && f > len - fade ? base * Math.max(0, (len - f) / fade) : base)}
            />
          </Sequence>
        );
      })}
    </>
  );
};
