import React from 'react';

const P: Record<string, React.ReactNode> = {
  play: <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.6-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z" fill="currentColor" />,
  pause: (
    <g fill="currentColor">
      <rect x="6" y="5" width="4.2" height="14" rx="1.2" />
      <rect x="13.8" y="5" width="4.2" height="14" rx="1.2" />
    </g>
  ),
  prev: <path d="M15 6 9 12l6 6M6 6v12" />,
  next: <path d="m9 6 6 6-6 6M18 6v12" />,
  restart: <path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4.5h4.5" />,
  sound: <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4ZM15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" />,
  muted: <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4ZM16 9.5l5 5m0-5-5 5" />,
  fullscreen: <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />,
  download: <path d="M12 4v11m0 0-4.5-4.5M12 15l4.5-4.5M5 19.5h14" />,
  edit: <path d="M4 20h4L19 9l-4-4L4 16v4Zm9-13 4 4" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  speed: <path d="M12 13.5 16 9M4.5 17a8.5 8.5 0 1 1 15 0" />,
  safe: <path d="M5 5h14v14H5zM9 9h6v6H9z" />,
  chevron: <path d="m7 10 5 5 5-5" />,
  prevScene: <path d="M18 6 12 12l6 6M11 6 5 12l6 6" />,
  nextScene: <path d="m6 6 6 6-6 6M13 6l6 6-6 6" />,
  quality: <path d="M4 18h16M7 14l3-4 3 3 4-6" />,
  undo: <path d="M9 7 4 12l5 5M4 12h10a6 6 0 0 1 0 12" transform="scale(1 .8) translate(0 -1)" />,
  redo: <path d="m15 7 5 5-5 5M20 12H10a6 6 0 0 0 0 12" transform="scale(1 .8) translate(0 -1)" />,
  back: <path d="M15 5 8 12l7 7" />,
  plus: <path d="M12 5v14M5 12h14" />,
  copy: <path d="M9 9h10v10H9zM5 15V5h10" />,
  lock: <path d="M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3" />,
};

export const Icon: React.FC<{ name: keyof typeof P | string; size?: number }> = ({ name, size = 22 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    {P[name]}
  </svg>
);
