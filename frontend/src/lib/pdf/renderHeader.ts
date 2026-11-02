// The first-page header band: QP Crimson fill, the white horizontal
// logo, a title, and the document number/revision/date read off like a
// drawing (style guide: Fira Mono "data" styling).
import { PDF_COLORS, PDF_PAGE, PDF_TEXT } from './theme';
import { sanitizeForFont } from './sanitizeForFont';
import type { PdfContext } from './pdfContext';
import type { PdfSubmissionInput } from './types';

const BAND_HEIGHT = 72;
const LOGO_HEIGHT = 26;
const BAND_PAD = 16;

export function renderHeader(ctx: PdfContext, input: PdfSubmissionInput): void {
  const { page, fontBold, fontMono, logo } = ctx;
  const top = PDF_PAGE.height;

  page.drawRectangle({
    x: 0,
    y: top - BAND_HEIGHT,
    width: PDF_PAGE.width,
    height: BAND_HEIGHT,
    color: PDF_COLORS.band,
  });

  const logoWidth = LOGO_HEIGHT * (logo.width / logo.height);
  const logoY = top - BAND_PAD - LOGO_HEIGHT;
  page.drawImage(logo, { x: PDF_PAGE.margin, y: logoY, width: logoWidth, height: LOGO_HEIGHT });

  page.drawText('Build Sheet', {
    x: PDF_PAGE.margin + logoWidth + 12,
    y: logoY + 7,
    size: PDF_TEXT.title,
    font: fontBold,
    color: PDF_COLORS.white,
  });

  const copyLabel = input.copy === 'internal' ? 'INTERNAL COPY' : 'CUSTOMER COPY';
  const copyLabelWidth = fontBold.widthOfTextAtSize(copyLabel, PDF_TEXT.small);
  page.drawText(copyLabel, {
    x: PDF_PAGE.width - PDF_PAGE.margin - copyLabelWidth,
    y: top - BAND_PAD - 10,
    size: PDF_TEXT.small,
    font: fontBold,
    color: PDF_COLORS.white,
  });

  const docLine = [
    input.documentNumber ? `Doc ${input.documentNumber}` : null,
    input.documentRevision ? `Rev ${input.documentRevision}` : null,
    `Submitted ${input.submittedAt.slice(0, 10)}`,
  ]
    .filter(Boolean)
    .join('   ');

  page.drawText(sanitizeForFont(docLine, fontMono), {
    x: PDF_PAGE.margin,
    y: logoY - 16,
    size: PDF_TEXT.small,
    font: fontMono,
    color: PDF_COLORS.white,
  });

  ctx.y = top - BAND_HEIGHT - 24;
}
