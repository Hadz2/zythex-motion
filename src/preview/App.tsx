import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Player, type PlayerRef } from '@remotion/player';
import { ADS, type AdId } from '../compositions/registry';
import { VIDEO, SAFE_ZONE } from '../config/video';
import { DEFAULT_VAULT, type VaultProps } from '../config/vault';
import { DEFAULT_CHECKOUT, type CheckoutProps } from '../config/checkout';
import { LogoMark } from '../components/Logo';
import { usePersistentState } from './usePersistentState';
import { EditorDrawer } from './EditorDrawer';
import { Icon } from './Icons';

const SPEEDS = [0.25, 0.5, 1, 1.5, 2];
const STORAGE_VERSION = 'v1';

const fmtTime = (frame: number) => {
  const s = frame / VIDEO.fps;
  return `${Math.floor(s).toString().padStart(2, '0')}.${Math.floor((s % 1) * 100).toString().padStart(2, '0')}`;
};

export const App: React.FC = () => {
  const [adId, setAdId] = usePersistentState<{ id: AdId }>(`zx-motion-ad-${STORAGE_VERSION}`, { id: 'TheVault' });
  const [vault, setVault] = usePersistentState<VaultProps>(`zx-motion-vault-${STORAGE_VERSION}`, DEFAULT_VAULT);
  const [checkout, setCheckout] = usePersistentState<CheckoutProps>(`zx-motion-checkout-${STORAGE_VERSION}`, DEFAULT_CHECKOUT);
  const ad = ADS.find((a) => a.id === adId.id) ?? ADS[0];
  const inputProps = ad.id === 'TheVault' ? vault : checkout;

  const playerRef = useRef<PlayerRef>(null);
  const [frame, setFrame] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [immersive, setImmersive] = useState(false);
  const [safeZones, setSafeZones] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [renderAvailable, setRenderAvailable] = useState<Record<string, boolean>>({});

  // Player events → UI state
  useEffect(() => {
    const p = playerRef.current;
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
  }, [ad.id]);

  // Reset playhead when switching ads
  useEffect(() => {
    setFrame(0);
    setPlaying(false);
  }, [ad.id]);

  // Is a rendered MP4 deployed alongside the preview?
  useEffect(() => {
    ADS.forEach((a) => {
      fetch(`/${a.renderFile}`, { method: 'HEAD' })
        .then((r) => setRenderAvailable((s) => ({ ...s, [a.id]: r.ok && (r.headers.get('content-type') ?? '').includes('video') })))
        .catch(() => setRenderAvailable((s) => ({ ...s, [a.id]: false })));
    });
  }, []);

  const step = useCallback(
    (d: number) => {
      const p = playerRef.current;
      if (!p) return;
      p.pause();
      const f = Math.min(ad.durationInFrames - 1, Math.max(0, p.getCurrentFrame() + d));
      p.seekTo(f);
      setFrame(f);
    },
    [ad.durationInFrames],
  );

  const restart = () => {
    playerRef.current?.seekTo(0);
    playerRef.current?.play();
  };

  const toggleFullscreen = () => {
    const el = document.querySelector('.stage') as HTMLElement | null;
    const canNative = !!el?.requestFullscreen && document.fullscreenEnabled;
    if (canNative && !immersive) {
      if (document.fullscreenElement) document.exitFullscreen();
      else el!.requestFullscreen().catch(() => setImmersive(true));
    } else {
      // iPhone Safari has no element fullscreen → immersive CSS mode
      setImmersive((v) => !v);
    }
  };

  // Keyboard shortcuts for desktop
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest('input, textarea, select')) return;
      if (e.key === ' ') {
        e.preventDefault();
        playerRef.current?.toggle();
      } else if (e.key === 'ArrowLeft') step(e.shiftKey ? -10 : -1);
      else if (e.key === 'ArrowRight') step(e.shiftKey ? 10 : 1);
      else if (e.key === 'Escape') setImmersive(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [step]);

  const pct = (frame / (ad.durationInFrames - 1)) * 100;
  const z = SAFE_ZONE;

  const playerStyle = useMemo(() => ({ width: '100%', height: '100%' }), []);

  return (
    <div className={`app ${immersive ? 'immersive' : ''}`}>
      <header className="topbar">
        <div className="brand">
          <LogoMark size={26} color="#36D6CE" strokeWidth={9} />
          <span className="wordmark">
            ZYTHEX <b>MOTION</b>
          </span>
        </div>
        <button className="pill-btn" onClick={() => setDrawer(true)}>
          <Icon name="edit" /> Edit
        </button>
      </header>

      <nav className="selector" role="tablist">
        {ADS.map((a) => (
          <button key={a.id} role="tab" aria-selected={a.id === ad.id} className={a.id === ad.id ? 'active' : ''} onClick={() => setAdId({ id: a.id })}>
            <span className="num">{a.number}</span> — {a.title}
          </button>
        ))}
      </nav>

      <main className="stage-wrap">
        <div className="stage">
          <Player
            key={ad.id}
            ref={playerRef}
            component={ad.component}
            inputProps={inputProps as unknown as Record<string, unknown>}
            durationInFrames={ad.durationInFrames}
            fps={VIDEO.fps}
            compositionWidth={VIDEO.width}
            compositionHeight={VIDEO.height}
            style={playerStyle}
            controls={false}
            clickToPlay
            doubleClickToFullscreen={false}
            loop
            playbackRate={speed}
            numberOfSharedAudioTags={16}
            initiallyMuted={false}
          />
          {safeZones && (
            <div className="safe-overlay" aria-hidden>
              <div style={{ top: 0, left: 0, right: 0, height: `${(z.top / VIDEO.height) * 100}%` }} />
              <div style={{ bottom: 0, left: 0, right: 0, height: `${(z.bottom / VIDEO.height) * 100}%` }} />
              <div style={{ top: `${(z.top / VIDEO.height) * 100}%`, bottom: `${(z.bottom / VIDEO.height) * 100}%`, right: 0, width: `${(z.right / VIDEO.width) * 100}%` }} />
              <div style={{ top: `${(z.top / VIDEO.height) * 100}%`, bottom: `${(z.bottom / VIDEO.height) * 100}%`, left: 0, width: `${(z.left / VIDEO.width) * 100}%` }} />
            </div>
          )}
          {!playing && frame === 0 && (
            <button className="big-play" onClick={() => playerRef.current?.play()} aria-label="Play">
              <Icon name="play" />
            </button>
          )}
          {immersive && (
            <button className="exit-immersive" onClick={() => setImmersive(false)} aria-label="Exit fullscreen">
              <Icon name="close" />
            </button>
          )}
        </div>
      </main>

      <section className="controls">
        <div className="timeline">
          <input
            type="range"
            min={0}
            max={ad.durationInFrames - 1}
            step={1}
            value={frame}
            style={{ '--pct': `${pct}%` } as React.CSSProperties}
            onChange={(e) => {
              const f = Number(e.target.value);
              playerRef.current?.seekTo(f);
              setFrame(f);
            }}
            onPointerDown={() => playerRef.current?.pause()}
            aria-label="Timeline"
          />
          <div className="time">
            <span>
              {fmtTime(frame)} <i>/ {fmtTime(ad.durationInFrames)}</i>
            </span>
            <span className="frame-no">
              F {frame.toString().padStart(3, '0')}
            </span>
          </div>
        </div>

        <div className="transport">
          <button onClick={restart} aria-label="Restart">
            <Icon name="restart" />
          </button>
          <button onClick={() => step(-1)} aria-label="Previous frame">
            <Icon name="prev" />
          </button>
          <button className="primary" onClick={() => playerRef.current?.toggle()} aria-label={playing ? 'Pause' : 'Play'}>
            <Icon name={playing ? 'pause' : 'play'} />
          </button>
          <button onClick={() => step(1)} aria-label="Next frame">
            <Icon name="next" />
          </button>
          <button
            onClick={() => {
              const p = playerRef.current;
              if (!p) return;
              if (p.isMuted()) p.unmute();
              else p.mute();
            }}
            aria-label={muted ? 'Unmute' : 'Mute'}
          >
            <Icon name={muted ? 'muted' : 'sound'} />
          </button>
        </div>

        <div className="toolbar">
          <label className="speed">
            <Icon name="speed" />
            <select value={speed} onChange={(e) => setSpeed(Number(e.target.value))} aria-label="Playback speed">
              {SPEEDS.map((s) => (
                <option key={s} value={s}>
                  {s}×
                </option>
              ))}
            </select>
          </label>
          <button className={safeZones ? 'on' : ''} onClick={() => setSafeZones((v) => !v)}>
            <Icon name="safe" /> Safe zones
          </button>
          <button onClick={toggleFullscreen}>
            <Icon name="fullscreen" /> Full
          </button>
          {renderAvailable[ad.id] ? (
            <a className="download" href={`/${ad.renderFile}`} download>
              <Icon name="download" /> MP4
            </a>
          ) : (
            <button className="download disabled" disabled title="No render deployed yet — run the GitHub Actions “Render videos” workflow">
              <Icon name="download" /> MP4
            </button>
          )}
        </div>
        <p className="hint">Preview is frame-accurate to the exported MP4. Tap the video to play/pause.</p>
      </section>

      <EditorDrawer
        open={drawer}
        onClose={() => setDrawer(false)}
        adId={ad.id}
        vault={vault}
        setVault={setVault}
        checkout={checkout}
        setCheckout={setCheckout}
      />
    </div>
  );
};
