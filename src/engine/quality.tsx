import { createContext, useContext } from 'react';

/**
 * Preview quality. Only the dashboard Player ever lowers this; renders always
 * use 'full', so reduced preview quality never affects exported video.
 */
export type PreviewQuality = 'performance' | 'balanced' | 'full';
export const QualityCtx = createContext<PreviewQuality>('full');
export const useQuality = () => useContext(QualityCtx);
