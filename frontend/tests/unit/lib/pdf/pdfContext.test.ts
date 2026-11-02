import { describe, it, expect } from 'vitest';
import { PDFDict, PDFDocument, PDFName, PDFRawStream, decodePDFRawStream } from 'pdf-lib';
import { createPdfContext, ensureSpace, contentWidth } from '@/lib/pdf/pdfContext';
import { PDF_PAGE } from '@/lib/pdf/theme';
import { loadBrandAssets } from '@/lib/pdf/brandAssets';

const assets = await loadBrandAssets();

describe('pdfContext', () => {
  it('starts a single page below the top margin, with the brand fonts and logo embedded', async () => {
    const ctx = await createPdfContext(assets);
    expect(ctx.doc.getPageCount()).toBe(1);
    expect(ctx.y).toBe(PDF_PAGE.height - PDF_PAGE.margin);
    expect(ctx.font).toBeDefined();
    expect(ctx.fontBold).toBeDefined();
    expect(ctx.fontMono).toBeDefined();
    expect(ctx.logo.width).toBeGreaterThan(0);
  });

  it('embeds every font as TrueType a PDF viewer can read, never WOFF2', async () => {
    const ctx = await createPdfContext(assets);
    ctx.page.drawText('Die 5 µm, 10 Ω', { font: ctx.font });
    const saved = await PDFDocument.load(await ctx.doc.save());

    const fontFiles = saved.context
      .enumerateIndirectObjects()
      .map(([, object]) => object)
      .filter((object): object is PDFDict => object instanceof PDFDict && object.has(PDFName.of('FontFile2')))
      .map((descriptor) => saved.context.lookup(descriptor.get(PDFName.of('FontFile2'))));

    expect(fontFiles).toHaveLength(3);
    for (const stream of fontFiles) {
      expect(stream).toBeInstanceOf(PDFRawStream);
      const bytes = decodePDFRawStream(stream as PDFRawStream).decode();
      expect(Array.from(bytes.slice(0, 4))).toEqual([0x00, 0x01, 0x00, 0x00]);
    }
  });

  it('reports the content width inside both margins', () => {
    expect(contentWidth()).toBe(PDF_PAGE.width - PDF_PAGE.margin * 2);
  });

  it('leaves the cursor alone when the block still fits', async () => {
    const ctx = await createPdfContext(assets);
    const before = ctx.y;
    ensureSpace(ctx, 10);
    expect(ctx.doc.getPageCount()).toBe(1);
    expect(ctx.y).toBe(before);
  });

  it('starts a new page and resets the cursor when the block does not fit', async () => {
    const ctx = await createPdfContext(assets);
    ctx.y = PDF_PAGE.margin + 5;
    ensureSpace(ctx, 20);
    expect(ctx.doc.getPageCount()).toBe(2);
    expect(ctx.y).toBe(PDF_PAGE.height - PDF_PAGE.margin);
    expect(ctx.page).toBe(ctx.doc.getPages()[1]);
  });
});
