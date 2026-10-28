// Input shape for renderSubmissionPdf. Deliberately separate from the
// Submission/FlowSectionView DB and flow-engine types: the renderer only
// needs this, so it does not depend on how the caller assembled it.
export type PdfCopy = 'customer' | 'internal';

export interface PdfSection {
  title: string;
  group?: string;
  fields: Array<{ label: string; value: unknown }>;
}

export interface PdfSubmissionInput {
  copy: PdfCopy;
  documentNumber: string | null;
  documentRevision: string | null;
  submissionId: string;
  status: string;
  submittedAt: string;
  sections: PdfSection[];
  // Internal copy only.
  reviewNotes?: string | null;
  reviewedByEmail?: string | null;
}
