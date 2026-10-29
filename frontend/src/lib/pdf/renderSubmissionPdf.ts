// Renders a build sheet submission to a PDF. Pure given its input: callers
// (the download route) are responsible for access checks and for shaping
// the submission + flow sections into a PdfSubmissionInput.
import { createPdfContext } from './pdfContext';
import { renderHeader } from './renderHeader';
import { renderSection } from './renderSection';
import { PdfGenerationError } from './errors';
import { STATUS_LABELS } from '@/lib/submissions/statusLabels';
import type { SubmissionStatus } from '@/lib/submissions/types';
import type { BrandAssets } from './brandAssets';
import type { PdfSubmissionInput } from './types';

function statusLabel(status: string): string {
  return STATUS_LABELS[status as SubmissionStatus] ?? status;
}

function internalReviewSection(input: PdfSubmissionInput) {
  const fields = [
    { label: 'Status', value: statusLabel(input.status) },
    ...(input.reviewedByEmail ? [{ label: 'Reviewed by', value: input.reviewedByEmail }] : []),
    ...(input.reviewNotes ? [{ label: 'Review notes', value: input.reviewNotes }] : []),
  ];
  return { title: 'Internal review', fields };
}

export async function renderSubmissionPdf(input: PdfSubmissionInput, assets: BrandAssets): Promise<Uint8Array> {
  try {
    const ctx = await createPdfContext(assets);
    renderHeader(ctx, input);

    for (const section of input.sections) {
      renderSection(ctx, section);
    }

    if (input.copy === 'internal') {
      renderSection(ctx, internalReviewSection(input));
    }

    return await ctx.doc.save();
  } catch (error) {
    throw new PdfGenerationError(error);
  }
}
