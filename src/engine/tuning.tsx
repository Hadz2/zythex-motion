import React, { createContext, useContext } from 'react';

/**
 * Animation tuning — every value is a multiplier where 1 = the designed motion.
 * Templates opt in to the sliders they actually honour (AdTemplate.tuning), so
 * the editor never shows a slider that does nothing.
 */
export type Tuning = {
  motionBlur: number;
  cameraZoom: number;
  cameraMove: number;
  spring: number;
  bounce: number;
  carouselSpeed: number;
  cardSize: number;
  cardSpacing: number;
  caseSpeed: number;
  transition: number;
  shadow: number;
  glow: number;
  backgroundMotion: number;
  textSpeed: number;
  float: number;
};

export const DEFAULT_TUNING: Tuning = {
  motionBlur: 1,
  cameraZoom: 1,
  cameraMove: 1,
  spring: 1,
  bounce: 1,
  carouselSpeed: 1,
  cardSize: 1,
  cardSpacing: 1,
  caseSpeed: 1,
  transition: 1,
  shadow: 1,
  glow: 1,
  backgroundMotion: 1,
  textSpeed: 1,
  float: 1,
};

export type TuningKey = keyof Tuning;

export const TUNING_DEFS: Record<TuningKey, { label: string; min: number; max: number; step: number; presets: [number, number, number] }> = {
  motionBlur: { label: 'Motion blur intensity', min: 0, max: 2, step: 0.05, presets: [0.4, 1, 1.6] },
  cameraZoom: { label: 'Camera zoom', min: 0, max: 2, step: 0.05, presets: [0.5, 1, 1.5] },
  cameraMove: { label: 'Camera movement', min: 0, max: 2, step: 0.05, presets: [0.5, 1, 1.5] },
  spring: { label: 'Spring intensity (snappiness)', min: 0.5, max: 2, step: 0.05, presets: [0.75, 1, 1.4] },
  bounce: { label: 'Bounce intensity', min: 0.4, max: 2, step: 0.05, presets: [0.6, 1, 1.6] },
  carouselSpeed: { label: 'Carousel speed', min: 0.6, max: 1.6, step: 0.05, presets: [0.75, 1, 1.35] },
  cardSize: { label: 'Card size', min: 0.75, max: 1.3, step: 0.01, presets: [0.88, 1, 1.15] },
  cardSpacing: { label: 'Card spacing', min: 0.4, max: 2.5, step: 0.05, presets: [0.6, 1, 1.6] },
  caseSpeed: { label: 'Case opening speed', min: 0.5, max: 2, step: 0.05, presets: [0.7, 1, 1.5] },
  transition: { label: 'Transition duration', min: 0.5, max: 2, step: 0.05, presets: [0.7, 1, 1.4] },
  shadow: { label: 'Shadow intensity', min: 0, max: 2, step: 0.05, presets: [0.5, 1, 1.5] },
  glow: { label: 'Glow intensity', min: 0, max: 2, step: 0.05, presets: [0.5, 1, 1.5] },
  backgroundMotion: { label: 'Background movement', min: 0, max: 3, step: 0.05, presets: [0.3, 1, 2] },
  textSpeed: { label: 'Text entrance speed', min: 0.5, max: 2, step: 0.05, presets: [0.75, 1, 1.4] },
  float: { label: 'Floating movement', min: 0, max: 3, step: 0.05, presets: [0.4, 1, 1.8] },
};

const TuningCtx = createContext<Tuning>(DEFAULT_TUNING);
let current: Tuning = DEFAULT_TUNING;

/** For pure helpers (springAt) that cannot call hooks. Set by <TuningProvider> during render. */
export const getTuning = () => current;

export const TuningProvider: React.FC<{ tuning?: Partial<Tuning>; children: React.ReactNode }> = ({ tuning, children }) => {
  const value = tuning ? { ...DEFAULT_TUNING, ...tuning } : DEFAULT_TUNING;
  current = value;
  return <TuningCtx.Provider value={value}>{children}</TuningCtx.Provider>;
};

export const useTuning = () => useContext(TuningCtx);
