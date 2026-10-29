import { describe, it, expect } from 'vitest';
import { PDFDocument, StandardFonts } from 'pdf-lib';
import { sanitizeForFont } from '@/lib/pdf/sanitizeForFont';

async function helvetica() {
  const doc = await PDFDocument.create();
  return doc.embedFont(StandardFonts.Helvetica);
}

describe('sanitizeForFont', () => {
  it('leaves WinAnsi-safe text untouched', async () => {
    const font = await helvetica();
    expect(sanitizeForFont('5 µm, ±0.1°, "quoted"', font)).toBe('5 µm, ±0.1°, "quoted"');
  });

  it('substitutes known technical symbols with readable text', async () => {
    const font = await helvetica();
    expect(sanitizeForFont('R = 10 Ω, Δt ≤ 5s, x ≥ 0, a → b', font)).toBe(
      'R = 10 ohm, deltat <= 5s, x >= 0, a -> b',
    );
  });

  it('falls back to ? for anything else unencodable (emoji, CJK)', async () => {
    const font = await helvetica();
    expect(sanitizeForFont('note 🔥 and 漢字', font)).toBe('note ? and ??');
  });

  it('never throws, so rendering a submission with any of these characters cannot 500', async () => {
    const font = await helvetica();
    expect(() => sanitizeForFont('Ω ≤ ≥ Δ → 🔥 漢字 µm °', font)).not.toThrow();
  });
});
