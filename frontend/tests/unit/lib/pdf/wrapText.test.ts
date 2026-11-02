import { describe, it, expect } from 'vitest';
import { PDFDocument, StandardFonts } from 'pdf-lib';
import { wrapText } from '@/lib/pdf/wrapText';

async function helvetica() {
  const doc = await PDFDocument.create();
  return doc.embedFont(StandardFonts.Helvetica);
}

describe('wrapText', () => {
  it('returns a single empty line for empty text', async () => {
    const font = await helvetica();
    expect(wrapText('', font, 10, 200)).toEqual(['']);
  });

  it('keeps short text on one line', async () => {
    const font = await helvetica();
    expect(wrapText('Short value', font, 10, 200)).toEqual(['Short value']);
  });

  it('wraps long text onto multiple lines within the max width', async () => {
    const font = await helvetica();
    const text = 'This is a long field value that should wrap across more than one line';
    const lines = wrapText(text, font, 10, 100);

    expect(lines.length).toBeGreaterThan(1);
    for (const line of lines) {
      expect(font.widthOfTextAtSize(line, 10)).toBeLessThanOrEqual(100);
    }
    expect(lines.join(' ')).toBe(text);
  });

  it('collapses extra whitespace between words', async () => {
    const font = await helvetica();
    expect(wrapText('a    b', font, 10, 200)).toEqual(['a b']);
  });

  it('keeps explicit newlines from a textarea value as separate lines', async () => {
    const font = await helvetica();
    expect(wrapText('Line one\nLine two', font, 10, 200)).toEqual(['Line one', 'Line two']);
  });

  it('keeps a blank line between paragraphs', async () => {
    const font = await helvetica();
    expect(wrapText('First\n\nSecond', font, 10, 200)).toEqual(['First', '', 'Second']);
  });

  it('hard-breaks a single token wider than the max width', async () => {
    const font = await helvetica();
    const longToken = 'x'.repeat(80);
    const lines = wrapText(longToken, font, 10, 60);

    expect(lines.length).toBeGreaterThan(1);
    expect(lines.join('')).toBe(longToken);
    for (const line of lines) {
      expect(font.widthOfTextAtSize(line, 10)).toBeLessThanOrEqual(60);
    }
  });

  it('still produces one character per line when even a single character cannot fit the width', async () => {
    const font = await helvetica();
    expect(wrapText('ab', font, 10, 1)).toEqual(['a', 'b']);
  });

  it('hard-breaks a long token mixed in with normal words', async () => {
    const font = await helvetica();
    const text = `a ${'y'.repeat(60)} b`;
    const lines = wrapText(text, font, 10, 60);

    for (const line of lines) {
      expect(font.widthOfTextAtSize(line, 10)).toBeLessThanOrEqual(60);
    }
  });
});
