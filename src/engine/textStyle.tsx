import React, { createContext, useContext } from 'react';

/** Per-field typographic overrides. Every property is optional; empty = designed style. */
export type TextStyle = {
  /** Font size multiplier. */
  scale?: number;
  weight?: number;
  color?: string;
  align?: 'left' | 'center' | 'right';
  /** Extra letter spacing in em. */
  letterSpacing?: number;
  lineHeight?: number;
  /** Position offset in composition px. */
  x?: number;
  y?: number;
  /** 0–1 drop-shadow strength. */
  shadow?: number;
  /** Highlight (accent word) colour. */
  highlight?: string;
};

export type TextStyles = Record<string, TextStyle | undefined>;

const Ctx = createContext<TextStyles>({});
export const TextStyleProvider: React.FC<{ styles?: TextStyles; children: React.ReactNode }> = ({ styles, children }) => (
  <Ctx.Provider value={styles ?? {}}>{children}</Ctx.Provider>
);

export function useTextStyle(key: string): TextStyle {
  return useContext(Ctx)[key] ?? EMPTY;
}
const EMPTY: TextStyle = {};

/** Merge a field's overrides into its designed CSS. Returns the base object untouched when there are none. */
export function styled(base: React.CSSProperties, ts: TextStyle): React.CSSProperties {
  if (ts === EMPTY || Object.keys(ts).length === 0) return base;
  const s: React.CSSProperties = { ...base };
  const fs = typeof base.fontSize === 'number' ? base.fontSize : undefined;
  if (ts.scale !== undefined && fs) s.fontSize = fs * ts.scale;
  if (ts.weight !== undefined) s.fontWeight = ts.weight;
  if (ts.color) s.color = ts.color;
  if (ts.align) {
    s.textAlign = ts.align;
    s.justifyContent = ts.align === 'left' ? 'flex-start' : ts.align === 'right' ? 'flex-end' : 'center';
  }
  if (ts.letterSpacing !== undefined) {
    const size = (s.fontSize as number) ?? 40;
    const baseLs = typeof base.letterSpacing === 'number' ? base.letterSpacing : 0;
    s.letterSpacing = baseLs + ts.letterSpacing * size;
  }
  if (ts.lineHeight !== undefined) s.lineHeight = ts.lineHeight;
  if (ts.shadow) s.textShadow = `0 ${4 + 10 * ts.shadow}px ${10 + 24 * ts.shadow}px rgba(0,0,0,${0.25 + 0.45 * ts.shadow})`;
  if (ts.x || ts.y) s.transform = `${base.transform ?? ''} translate(${ts.x ?? 0}px, ${ts.y ?? 0}px)`.trim();
  return s;
}

/** Wrapper that applies only the position offset (for elements whose own transform is animated). */
export const Offset: React.FC<{ ts: TextStyle; children: React.ReactNode; style?: React.CSSProperties }> = ({ ts, children, style }) =>
  ts.x || ts.y ? <div style={{ transform: `translate(${ts.x ?? 0}px, ${ts.y ?? 0}px)`, ...style }}>{children}</div> : <>{children}</>;
