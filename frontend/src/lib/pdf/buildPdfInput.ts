// Maps a submission row and its resolved flow sections to the renderer's
// input shape. Internal-only fields (review notes, reviewer) are included
// only when copy is 'internal'.
import type { PdfCopy, PdfSubmissionInput } from './types';

interface SubmissionForPdf {
  id: string;
  status: string;
  document_number?: string | null;
  document_revision?: string | null;
  review_notes?: string | null;
  created_at: string;
}

interface FlowSectionForPdf {
  title: string;
  group?: string;
  fields: Array<{ label: string; value: unknown }>;
}

export function buildPdfInput(
  submission: SubmissionForPdf,
  sections: FlowSectionForPdf[],
  copy: PdfCopy,
  reviewedByEmail: string | null = null,
): PdfSubmissionInput {
  return {
    copy,
    documentNumber: submission.document_number ?? null,
    documentRevision: submission.document_revision ?? null,
    submissionId: submission.id,
    status: submission.status,
    submittedAt: submission.created_at,
    sections: sections.map(({ title, group, fields }) => ({ title, group, fields })),
    ...(copy === 'internal'
      ? { reviewNotes: submission.review_notes ?? null, reviewedByEmail }
      : {}),
  };
}
