// Mutable drawing state shared by the section/field renderers: the current
// page and vertical cursor, plus the two embedded fonts. Kept as a plain
// object (not a class) so callers can read/replace fields directly.
import { PDFDocument, PDFFont, PDFPage, StandardFonts } from 'pdf-lib';
import { PDF_PAGE } from './theme';

export interface PdfContext {
  doc: PDFDocument;
  font: PDFFont;
  fontBold: PDFFont;
  page: PDFPage;
  y: number;
}

export async function createPdfContext(): Promise<PdfContext> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);
  const page = doc.addPage([PDF_PAGE.width, PDF_PAGE.height]);
  return { doc, font, fontBold, page, y: PDF_PAGE.height - PDF_PAGE.margin };
}

export function contentWidth(): number {
  return PDF_PAGE.width - PDF_PAGE.margin * 2;
}

// Starts a fresh page and resets the cursor when the next block would not
// fit above the bottom margin.
export function ensureSpace(ctx: PdfContext, needed: number): void {
  if (ctx.y - needed >= PDF_PAGE.margin) return;
  ctx.page = ctx.doc.addPage([PDF_PAGE.width, PDF_PAGE.height]);
  ctx.y = PDF_PAGE.height - PDF_PAGE.margin;
}
