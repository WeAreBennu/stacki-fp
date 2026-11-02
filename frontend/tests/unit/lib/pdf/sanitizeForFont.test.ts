import { describe, it, expect } from 'vitest';
import { PDFDocument, StandardFonts } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import { sanitizeForFont } from '@/lib/pdf/sanitizeForFont';
import { loadBrandAssets } from '@/lib/pdf/brandAssets';

async function helvetica() {
  const doc = await PDFDocument.create();
  return doc.embedFont(StandardFonts.Helvetica);
}

async function embeddedFiraSans() {
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  return doc.embedFont((await loadBrandAssets()).fontRegular);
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

  it('keeps symbols the embedded Fira Sans font has (Greek, comparison signs, arrows)', async () => {
    const font = await embeddedFiraSans();
    expect(sanitizeForFont('R = 10 Ω, Δt ≤ 5s, x ≥ 0, a → b', font)).toBe('R = 10 Ω, Δt ≤ 5s, x ≥ 0, a → b');
  });

  it('falls back to ? for characters Fira lacks, instead of drawing an empty box', async () => {
    const font = await embeddedFiraSans();
    expect(sanitizeForFont('note 🔥 and 漢字', font)).toBe('note ? and ??');
  });

  it('keeps line breaks and tabs for wrapText to lay out', async () => {
    const font = await embeddedFiraSans();
    expect(sanitizeForFont('line one\r\nline\ttwo', font)).toBe('line one\r\nline\ttwo');
  });
});
