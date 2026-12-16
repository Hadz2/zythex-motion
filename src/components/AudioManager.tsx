import React from 'react';
import { Audio, Sequence, staticFile, useVideoConfig } from 'remotion';
import { SOUNDS, SOUND_SECONDS, type AudioMix, type SoundId } from '../config/audio';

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
        const fileFrames = Math.ceil(SOUND_SECONDS[e.sound] * fps);
        const len = Math.max(1, Math.min(e.length ?? fileFrames, durationInFrames - e.frame));
        if (e.frame >= durationInFrames || len <= 0) return null;
        const bus = e.bus === 'music' ? mix.music : mix.sfx;
        const base = Math.max(0, Math.min(1, (e.volume ?? 1) * bus * mix.master));
        if (base <= 0.001) return null;
        const fade = e.fadeOut ?? 0;
        return (
          <Sequence key={`${e.sound}-${e.frame}-${i}`} from={e.frame} durationInFrames={len} layout="none" name={`♪ ${e.sound}`}>
            <Audio
              src={staticFile(SOUNDS[e.sound])}
              volume={(f) => (fade > 0 && f > len - fade ? base * Math.max(0, (len - f) / fade) : base)}
            />
          </Sequence>
        );
      })}
    </>
  );
};
