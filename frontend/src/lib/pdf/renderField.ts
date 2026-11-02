// One label/value row: a small bold label line, then the value wrapped to
// the page width. Mutates the shared context's cursor as it draws.
import { PDF_COLORS, PDF_PAGE, PDF_TEXT } from './theme';
import { contentWidth, ensureSpace } from './pdfContext';
import { stringifyFieldValue } from './fieldValue';
import { wrapText } from './wrapText';
import { sanitizeForFont } from './sanitizeForFont';
import type { PdfContext } from './pdfContext';

const LINE_GAP = 2;
const FIELD_GAP = 6;

export function renderField(ctx: PdfContext, label: string, value: unknown): void {
  const width = contentWidth();

  ensureSpace(ctx, PDF_TEXT.label + LINE_GAP);
  ctx.page.drawText(sanitizeForFont(label, ctx.fontBold), {
    x: PDF_PAGE.margin,
    y: ctx.y,
    size: PDF_TEXT.label,
    font: ctx.fontBold,
    color: PDF_COLORS.mutedInk,
  });
  ctx.y -= PDF_TEXT.label + LINE_GAP;

  const safeValue = sanitizeForFont(stringifyFieldValue(value), ctx.font);
  const lines = wrapText(safeValue, ctx.font, PDF_TEXT.body, width);
  for (const line of lines) {
    ensureSpace(ctx, PDF_TEXT.body + LINE_GAP);
    ctx.page.drawText(line, {
      x: PDF_PAGE.margin,
      y: ctx.y,
      size: PDF_TEXT.body,
      font: ctx.font,
      color: PDF_COLORS.ink,
    });
    ctx.y -= PDF_TEXT.body + LINE_GAP;
  }

  ctx.y -= FIELD_GAP;
}
