/** Global video delivery spec — shared by both advertisements. */
export const VIDEO = {
  width: 1080,
  height: 1920,
  fps: 60,
} as const;

/**
 * Platform safe zones (1080×1920). Conservative union of TikTok and
 * Instagram Reels UI overlays: top status/tab bar, bottom caption + CTA,
 * right-hand action rail. Keep key copy, prices and logos inside `content`.
 */
export const SAFE_ZONE = {
  top: 220,
  bottom: 420,
  left: 72,
  right: 150,
  /** Box that all critical content must stay inside. */
  content: { x: 72, y: 220, width: 1080 - 72 - 150, height: 1920 - 220 - 420 },
} as const;

/** Convert seconds to an integer frame at the project frame rate. */
export const sec = (s: number) => Math.round(s * VIDEO.fps);
