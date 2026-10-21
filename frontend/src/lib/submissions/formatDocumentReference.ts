import type { Submission } from './types';

// "FM-1234 Rev B", "FM-1234" when there's no revision, or "-" when the
// submission predates document number/revision snapshotting (Issue #124).
export function formatDocumentReference(
  submission: Pick<Submission, 'document_number' | 'document_revision'>
): string {
  if (!submission.document_number) {
    return '-';
  }
  return submission.document_revision
    ? `${submission.document_number} Rev ${submission.document_revision}`
    : submission.document_number;
}
