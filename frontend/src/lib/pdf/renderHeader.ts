// The first-page header band: QP Crimson fill, the title, and the
// document number/revision/copy mark read off like a drawing (style
// guide: mono "data" styling, approximated here with the base font since
// no custom fonts are embedded yet - see the PR for the follow-up).
import { PDF_COLORS, PDF_PAGE, PDF_TEXT } from './theme';
import { sanitizeForFont } from './sanitizeForFont';
import type { PdfContext } from './pdfContext';
import type { PdfSubmissionInput } from './types';

const BAND_HEIGHT = 64;

export function renderHeader(ctx: PdfContext, input: PdfSubmissionInput): void {
  const { page, font, fontBold } = ctx;
  const top = PDF_PAGE.height;

  page.drawRectangle({
    x: 0,
    y: top - BAND_HEIGHT,
    width: PDF_PAGE.width,
    height: BAND_HEIGHT,
    color: PDF_COLORS.band,
  });

  page.drawText('QP Technologies - Build Sheet', {
    x: PDF_PAGE.margin,
    y: top - 30,
    size: PDF_TEXT.title,
    font: fontBold,
    color: PDF_COLORS.white,
  });

  const copyLabel = input.copy === 'internal' ? 'INTERNAL COPY' : 'CUSTOMER COPY';
  const docLine = [
    input.documentNumber ? `Doc ${input.documentNumber}` : null,
    input.documentRevision ? `Rev ${input.documentRevision}` : null,
    `Submitted ${input.submittedAt.slice(0, 10)}`,
    copyLabel,
  ]
    .filter(Boolean)
    .join('  -  ');

  page.drawText(sanitizeForFont(docLine, font), {
    x: PDF_PAGE.margin,
    y: top - 48,
    size: PDF_TEXT.small,
    font,
    color: PDF_COLORS.white,
  });

  ctx.y = top - BAND_HEIGHT - 24;
}
