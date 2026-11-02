// Mutable drawing state shared by the section/field renderers: the current
// page and vertical cursor, the three embedded QP brand fonts (Fira Sans
// Regular/SemiBold, Fira Mono for document numbers and dates), and the
// embedded logo image.
import { PDFDocument, PDFFont, PDFImage, PDFPage } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import { PDF_PAGE } from './theme';
import type { BrandAssets } from './brandAssets';

export interface PdfContext {
  doc: PDFDocument;
  font: PDFFont;
  fontBold: PDFFont;
  fontMono: PDFFont;
  logo: PDFImage;
  page: PDFPage;
  y: number;
}

export async function createPdfContext(assets: BrandAssets): Promise<PdfContext> {
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);

  // Embedded whole, not subset: pdf-lib's subsetter drops glyphs from
  // Google's Fira builds (a subset "Die 5 µm" renders as just "5").
  const font = await doc.embedFont(assets.fontRegular);
  const fontBold = await doc.embedFont(assets.fontSemiBold);
  const fontMono = await doc.embedFont(assets.fontMono);
  const logo = await doc.embedPng(assets.logo);
  const page = doc.addPage([PDF_PAGE.width, PDF_PAGE.height]);

  return { doc, font, fontBold, fontMono, logo, page, y: PDF_PAGE.height - PDF_PAGE.margin };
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
