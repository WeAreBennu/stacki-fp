// Keeps text printable in the font it is drawn with. An embedded font
// (Fira) never throws for a character it lacks; it silently draws an empty
// box. A standard font (Helvetica) throws instead, which would turn the
// whole download into a 500. So each character is checked against the
// font's own character set: missing technical symbols get a readable
// substitute, anything else missing becomes "?".
import type { PDFFont } from 'pdf-lib';

const REPLACEMENTS: Record<string, string> = {
  'Ω': 'ohm',
  'Δ': 'delta',
  '≤': '<=',
  '≥': '>=',
  '→': '->',
};

// Line breaks and tabs are never in a font's character set; wrapText
// handles them before anything is drawn.
const LAYOUT_CHARS = new Set(['\n', '\r', '\t']);

const charsets = new WeakMap<PDFFont, Set<number>>();

function charsetOf(font: PDFFont): Set<number> {
  let charset = charsets.get(font);
  if (!charset) {
    charset = new Set(font.getCharacterSet());
    charsets.set(font, charset);
  }
  return charset;
}

export function sanitizeForFont(text: string, font: PDFFont): string {
  const charset = charsetOf(font);
  return Array.from(text)
    .map((char) => {
      if (LAYOUT_CHARS.has(char) || charset.has(char.codePointAt(0) as number)) return char;
      return REPLACEMENTS[char] ?? '?';
    })
    .join('');
}
