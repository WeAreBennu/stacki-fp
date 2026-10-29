// A section heading (the module name, labelled with its build when it is
// one of a repeated build's sections) followed by its filled fields.
// Sections with no filled fields do not print at all.
import { PDF_COLORS, PDF_PAGE, PDF_TEXT } from './theme';
import { ensureSpace } from './pdfContext';
import { renderField } from './renderField';
import { sanitizeForFont } from './sanitizeForFont';
import type { PdfContext } from './pdfContext';
import type { PdfSection } from './types';

const SECTION_GAP = 10;

export function renderSection(ctx: PdfContext, section: PdfSection): void {
  if (section.fields.length === 0) return;

  ensureSpace(ctx, PDF_TEXT.sectionHeading + 14);

  const heading = sanitizeForFont(
    section.group ? `${section.group}: ${section.title}` : section.title,
    ctx.fontBold,
  );
  ctx.page.drawText(heading, {
    x: PDF_PAGE.margin,
    y: ctx.y,
    size: PDF_TEXT.sectionHeading,
    font: ctx.fontBold,
    color: PDF_COLORS.ink,
  });
  ctx.y -= PDF_TEXT.sectionHeading + 4;

  ctx.page.drawLine({
    start: { x: PDF_PAGE.margin, y: ctx.y },
    end: { x: PDF_PAGE.width - PDF_PAGE.margin, y: ctx.y },
    thickness: 1.5,
    color: PDF_COLORS.ruleStrong,
  });
  ctx.y -= 10;

  for (const field of section.fields) {
    renderField(ctx, field.label, field.value);
  }

  ctx.y -= SECTION_GAP;
}
