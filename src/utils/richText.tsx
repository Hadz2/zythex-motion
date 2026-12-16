import React from 'react';

/**
 * Tiny markup for highlighted key words in editable copy:
 *   *gold words*   _aqua words_
 */
export function renderRichText(text: string, colors: { star: string; underscore: string }): React.ReactNode[] {
  const out: React.ReactNode[] = [];
  const re = /(\*[^*]+\*|_[^_]+_)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let key = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const token = m[0];
    const color = token[0] === '*' ? colors.star : colors.underscore;
    out.push(
      <span key={key++} style={{ color }}>
        {token.slice(1, -1)}
      </span>,
    );
    last = m.index + token.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export const stripMarkup = (text: string) => text.replace(/[*_]/g, '');
