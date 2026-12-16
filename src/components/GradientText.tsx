import React from 'react';

/**
 * Heavy display type with a polished, dimensional finish:
 *   • back layer: solid extrusion built from stacked 1px text-shadows
 *   • face: gradient fill (background-clip: text)
 *   • optional moving specular sheen
 */
export const GradientText: React.FC<{
  children: string;
  gradient: string;
  depthColor: string;
  depth?: number;
  shadowColor?: string;
  /** Sheen position 0–1 (sweeps left → right). Omit for none. */
  sheen?: number;
  style?: React.CSSProperties;
}> = ({ children, gradient, depthColor, depth = 10, shadowColor = 'rgba(0, 60, 64, 0.22)', sheen, style }) => {
  const extrusion = Array.from({ length: depth }, (_, k) => `0 ${k + 1}px 0 ${depthColor}`).concat(`0 ${depth + 18}px 36px ${shadowColor}`).join(', ');
  const base: React.CSSProperties = { whiteSpace: 'nowrap', lineHeight: 1, ...style };
  const p = sheen !== undefined ? -20 + sheen * 140 : null;
  return (
    <div style={{ position: 'relative', display: 'inline-block' }}>
      <div aria-hidden style={{ ...base, position: 'absolute', inset: 0, color: depthColor, textShadow: extrusion }}>
        {children}
      </div>
      <div style={{ ...base, position: 'relative', backgroundImage: gradient, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' }}>{children}</div>
      {p !== null && p > -20 && p < 120 && (
        <div
          aria-hidden
          style={{
            ...base,
            position: 'absolute',
            inset: 0,
            backgroundImage: `linear-gradient(105deg, rgba(255,255,255,0) ${p - 12}%, rgba(255,255,255,0.65) ${p}%, rgba(255,255,255,0) ${p + 12}%)`,
            WebkitBackgroundClip: 'text',
            backgroundClip: 'text',
            color: 'transparent',
          }}
        >
          {children}
        </div>
      )}
    </div>
  );
};
