import React, { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { Player, type PlayerRef } from '@remotion/player';
import { Studio, type StudioProps } from '../engine/Studio';
import type { Segment } from '../engine/document';
import type { PreviewQuality } from '../engine/quality';
import { SAFE_ZONE, VIDEO } from '../config/video';
import { Icon } from './Icons';

export const SPEEDS = [0.25, 0.5, 0.75, 1, 1.5, 2];
export type StageHandle = { seek: (frame60: number, play?: boolean) => void; pause: () => void };

const fmt = (f: number) => {
  const s = f / 60;
  return `${Math.floor(s / 60)}:${Math.floor(s % 60).toString().padStart(2, '0')}.${Math.floor((s % 1) * 10)}`;
};

/**
 * Preview player + timeline. Always runs at 60 fps on the Studio composition —
 * exactly what the export renders (export fps/resolution are applied server-side).
 */
export const Stage = forwardRef<
  StageHandle,
  {
    studio: StudioProps;
    duration: number;
    segments: Segment[];
    quality: PreviewQuality;
    onQuality: (q: PreviewQuality) => void;
    compact?: boolean;
  }
>(({ studio, duration, segments, quality, onQuality, compact }, ref) => {
  const player = useRef<PlayerRef>(null);
  const [frame, setFrame] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [safe, setSafe] = useState(false);
  const [immersive, setImmersive] = useState(false);
  const last = Math.max(0, duration - 1);

  useEffect(() => {
    const p = player.current;
    if (!p) return;
    const onFrame = (e: { detail: { frame: number } }) => setFrame(e.detail.frame);
    const onPlay = () => setPlaying(true);
    const onPause = () => setPlaying(false);
    const onMute = (e: { detail: { isMuted: boolean } }) => setMuted(e.detail.isMuted);
    p.addEventListener('frameupdate', onFrame);
    p.addEventListener('seeked', onFrame);
    p.addEventListener('play', onPlay);
    p.addEventListener('pause', onPause);
    p.addEventListener('mutechange', onMute);
    return () => {
      p.removeEventListener('frameupdate', onFrame);
      p.removeEventListener('seeked', onFrame);
      p.removeEventListener('play', onPlay);
      p.removeEventListener('pause', onPause);
      p.removeEventListener('mutechange', onMute);
    };
  }, []);

  // keep the playhead inside a shortened timeline
  useEffect(() => {
    if (frame > last) {
      player.current?.seekTo(last);
      setFrame(last);
    }
  }, [last, frame]);

  const seek = useCallback(
    (f: number, play?: boolean) => {
      const p = player.current;
      if (!p) return;
      const t = Math.max(0, Math.min(last, Math.round(f)));
      p.seekTo(t);
      setFrame(t);
      if (play) p.play();
      else p.pause();
    },
    [last],
  );
  useImperativeHandle(ref, () => ({ seek, pause: () => player.current?.pause() }), [seek]);

  const sceneIdx = segments.findIndex((s) => frame >= s.outStart && frame < s.outStart + s.len);
  const goScene = (d: number) => {
    if (!segments.length) return;
    let i = sceneIdx < 0 ? 0 : sceneIdx;
    // "previous" from inside a scene first returns to its start
    if (d < 0 && sceneIdx >= 0 && frame - segments[sceneIdx].outStart > 20) i = sceneIdx;
    else i = Math.max(0, Math.min(segments.length - 1, i + d));
    seek(segments[i].outStart, playing);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest('input, textarea, select, [contenteditable]')) return;
      if (e.key === ' ') {
        e.preventDefault();
        player.current?.toggle();
      } else if (e.key === 'ArrowLeft') seek(frame - (e.shiftKey ? 10 : 1));
      else if (e.key === 'ArrowRight') seek(frame + (e.shiftKey ? 10 : 1));
      else if (e.key === 'Escape') setImmersive(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [seek, frame]);

  const style = useMemo(() => ({ width: '100%', height: '100%' }), []);
  const z = SAFE_ZONE;
  const pct = (v: number) => `${(v / Math.max(1, last)) * 100}%`;

  return (
    <div className={`ed-stage ${immersive ? 'immersive' : ''} ${compact ? 'compact' : ''}`}>
      <div className="ed-screen-wrap">
        <div className="ed-screen" data-testid="preview">
          <Player
            ref={player}
            component={Studio}
            inputProps={studio}
            durationInFrames={Math.max(1, duration)}
            fps={60}
            compositionWidth={VIDEO.width}
            compositionHeight={VIDEO.height}
            style={style}
            controls={false}
            clickToPlay
            doubleClickToFullscreen={false}
            loop
            playbackRate={speed}
            numberOfSharedAudioTags={24}
          />
          {safe && (
            <div className="safe-overlay" aria-hidden>
              <div style={{ top: 0, left: 0, right: 0, height: `${(z.top / VIDEO.height) * 100}%` }} />
              <div style={{ bottom: 0, left: 0, right: 0, height: `${(z.bottom / VIDEO.height) * 100}%` }} />
              <div style={{ top: `${(z.top / VIDEO.height) * 100}%`, bottom: `${(z.bottom / VIDEO.height) * 100}%`, right: 0, width: `${(z.right / VIDEO.width) * 100}%` }} />
              <div style={{ top: `${(z.top / VIDEO.height) * 100}%`, bottom: `${(z.bottom / VIDEO.height) * 100}%`, left: 0, width: `${(z.left / VIDEO.width) * 100}%` }} />
            </div>
          )}
          {!playing && frame === 0 && (
            <button className="big-play" onClick={() => player.current?.play()} aria-label="Play">
              <Icon name="play" />
            </button>
          )}
          {immersive && (
            <button className="exit-immersive" onClick={() => setImmersive(false)} aria-label="Exit fullscreen">
              <Icon name="close" />
            </button>
          )}
        </div>
      </div>

      <section className="ed-transport-card">
        <div className="ed-timeline">
          <div className="ed-markers" aria-hidden>
            {segments.map((s, i) => (
              <button
                key={s.entry.uid}
                tabIndex={-1}
                className={`ed-marker ${i === sceneIdx ? 'cur' : ''}`}
                style={{ left: pct(s.outStart), width: pct(s.len) }}
                onClick={() => seek(s.outStart, playing)}
                title={s.scene.name}
              >
                <span>{s.scene.name}</span>
              </button>
            ))}
          </div>
          <input
            type="range"
            min={0}
            max={last}
            step={1}
            value={Math.min(frame, last)}
            style={{ '--pct': pct(frame) } as React.CSSProperties}
            onChange={(e) => seek(Number(e.target.value), false)}
            onPointerDown={() => player.current?.pause()}
            aria-label="Timeline"
          />
          <div className="time">
            <span>
              {fmt(frame)} <i>/ {fmt(duration)}</i>
            </span>
            <span className="scene-no">{sceneIdx >= 0 ? `${sceneIdx + 1}/${segments.length} · ${segments[sceneIdx].scene.name}` : ''}</span>
          </div>
        </div>

        <div className="transport">
          <button onClick={() => goScene(-1)} aria-label="Previous scene">
            <Icon name="prevScene" />
          </button>
          <button onClick={() => seek(frame - 1)} aria-label="Previous frame">
            <Icon name="prev" />
          </button>
          <button className="primary" onClick={() => player.current?.toggle()} aria-label={playing ? 'Pause' : 'Play'}>
            <Icon name={playing ? 'pause' : 'play'} />
          </button>
          <button onClick={() => seek(frame + 1)} aria-label="Next frame">
            <Icon name="next" />
          </button>
          <button onClick={() => goScene(1)} aria-label="Next scene">
            <Icon name="nextScene" />
          </button>
        </div>

        <div className="ed-toolbar">
          <label className="speed" title="Playback speed">
            <Icon name="speed" />
            <select value={speed} onChange={(e) => setSpeed(Number(e.target.value))} aria-label="Playback speed">
              {SPEEDS.map((s) => (
                <option key={s} value={s}>
                  {s}×
                </option>
              ))}
            </select>
          </label>
          <label className="speed" title="Preview quality (exports are always full quality)">
            <Icon name="quality" />
            <select value={quality} onChange={(e) => onQuality(e.target.value as PreviewQuality)} aria-label="Preview quality">
              <option value="performance">Perf.</option>
              <option value="balanced">Balanced</option>
              <option value="full">Full</option>
            </select>
          </label>
          <button
            onClick={() => {
              const p = player.current;
              if (!p) return;
              if (p.isMuted()) p.unmute();
              else p.mute();
            }}
            aria-label={muted ? 'Unmute' : 'Mute'}
          >
            <Icon name={muted ? 'muted' : 'sound'} />
          </button>
          <button className={safe ? 'on' : ''} onClick={() => setSafe((v) => !v)} aria-label="Safe zones" aria-pressed={safe}>
            <Icon name="safe" />
          </button>
          <button
            onClick={() => {
              const el = document.querySelector('.ed-screen') as HTMLElement | null;
              if (el?.requestFullscreen && document.fullscreenEnabled && !immersive) {
                if (document.fullscreenElement) document.exitFullscreen();
                else el.requestFullscreen().catch(() => setImmersive(true));
              } else setImmersive((v) => !v);
            }}
            aria-label="Fullscreen"
          >
            <Icon name="fullscreen" />
          </button>
        </div>
      </section>
    </div>
  );
});
Stage.displayName = 'Stage';
