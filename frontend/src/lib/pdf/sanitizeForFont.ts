// Standard PDF fonts (Helvetica) only encode WinAnsi. A character outside
// it (Greek letters, comparison operators, arrows, emoji, CJK) throws from
// pdf-lib and would otherwise turn the whole download into a 500. Known
// technical symbols get a readable substitute; anything else still
// unencodable falls back to "?" rather than crashing.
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
