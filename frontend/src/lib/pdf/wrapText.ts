// Wraps text against a PDF font's measured width, so field values of any
// length stay inside the page margins. Explicit newlines (textarea values)
// are kept as line breaks rather than collapsed into one paragraph; a
// single token wider than the page (a long id, a URL with no spaces) is
// hard-broken so it cannot run off the edge.
import type { PDFFont } from 'pdf-lib';

function breakLongWord(word: string, font: PDFFont, size: number, maxWidth: number): string[] {
  if (font.widthOfTextAtSize(word, size) <= maxWidth) return [word];

  const chunks: string[] = [];
  let chunk = '';
  for (const char of word) {
    const candidate = chunk + char;
    if (chunk === '' || font.widthOfTextAtSize(candidate, size) <= maxWidth) {
      chunk = candidate;
    } else {
      chunks.push(chunk);
      chunk = char;
    }
  }
  chunks.push(chunk);
  return chunks;
}

function wrapParagraph(paragraph: string, font: PDFFont, size: number, maxWidth: number): string[] {
  const words = paragraph.split(/\s+/).filter(Boolean);
  if (words.length === 0) return [''];

  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    for (const piece of breakLongWord(word, font, size, maxWidth)) {
      const candidate = current ? `${current} ${piece}` : piece;
      if (font.widthOfTextAtSize(candidate, size) <= maxWidth) {
        current = candidate;
      } else {
        if (current) lines.push(current);
        current = piece;
      }
    }
  }
  lines.push(current);
  return lines;
}

export function wrapText(text: string, font: PDFFont, size: number, maxWidth: number): string[] {
  return text.split('\n').flatMap((paragraph) => wrapParagraph(paragraph, font, size, maxWidth));
}
