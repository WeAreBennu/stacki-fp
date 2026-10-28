import { describe, it, expect } from 'vitest';
import { createPdfContext, ensureSpace, contentWidth } from '@/lib/pdf/pdfContext';
import { PDF_PAGE } from '@/lib/pdf/theme';

describe('pdfContext', () => {
  it('starts a single page below the top margin', async () => {
    const ctx = await createPdfContext();
    expect(ctx.doc.getPageCount()).toBe(1);
    expect(ctx.y).toBe(PDF_PAGE.height - PDF_PAGE.margin);
  });

  it('reports the content width inside both margins', () => {
    expect(contentWidth()).toBe(PDF_PAGE.width - PDF_PAGE.margin * 2);
  });

  it('leaves the cursor alone when the block still fits', async () => {
    const ctx = await createPdfContext();
    const before = ctx.y;
    ensureSpace(ctx, 10);
    expect(ctx.doc.getPageCount()).toBe(1);
    expect(ctx.y).toBe(before);
  });

  it('starts a new page and resets the cursor when the block does not fit', async () => {
    const ctx = await createPdfContext();
    ctx.y = PDF_PAGE.margin + 5;
    ensureSpace(ctx, 20);
    expect(ctx.doc.getPageCount()).toBe(2);
    expect(ctx.y).toBe(PDF_PAGE.height - PDF_PAGE.margin);
    expect(ctx.page).toBe(ctx.doc.getPages()[1]);
  });
});
