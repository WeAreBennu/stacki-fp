// Standard PDF fonts (Helvetica) only encode WinAnsi: a character outside
// it throws from pdf-lib and would otherwise turn the whole download into
// a 500. Known technical symbols (Greek letters, comparison operators,
// arrows) get a readable substitute regardless of font; anything else
// still unencodable falls back to "?". The PDF now embeds Fira Sans/Mono
// (TrueType, via @pdf-lib/fontkit), which does not throw per-character at
// all - so with that font, unknown characters (emoji, CJK) pass through
// unchanged rather than falling back to "?"; either way nothing throws.
import type { PDFFont } from 'pdf-lib';

const REPLACEMENTS: Record<string, string> = {
  'Ω': 'ohm',
  'Δ': 'delta',
  '≤': '<=',
  '≥': '>=',
  '→': '->',
};

function canEncode(char: string, font: PDFFont): boolean {
  try {
    font.widthOfTextAtSize(char, 1);
    return true;
  } catch {
    return false;
  }
}

export function sanitizeForFont(text: string, font: PDFFont): string {
  return Array.from(text)
    .map((char) => {
      if (char in REPLACEMENTS) return REPLACEMENTS[char];
      return canEncode(char, font) ? char : '?';
    })
    .join('');
}
