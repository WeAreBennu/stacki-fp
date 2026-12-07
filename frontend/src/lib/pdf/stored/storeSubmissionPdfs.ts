// PDF-on-submit (Phase II, ADR 0001 row 4b): renders both copies of a new
// submission and stores them. Never throws: a failed copy is reported and
// the other still runs, and the submit itself has already succeeded.
import type { PdfCopy } from '../types';
import { submissionPdfBytes } from './submissionPdfBytes';
import type { PdfSourceSubmission, SubmissionPdfDeps } from './types';

const COPIES: readonly PdfCopy[] = ['customer', 'internal'];

export async function storeSubmissionPdfs(
  deps: SubmissionPdfDeps,
  loadSubmission: (id: string) => Promise<PdfSourceSubmission | null>,
  submissionId: string,
): Promise<void> {
  let submission: PdfSourceSubmission | null;
  try {
    submission = await loadSubmission(submissionId);
  } catch (error) {
    deps.report(error, { submissionId, step: 'load submission for PDF' });
    return;
  }
  if (!submission) return;

  for (const copy of COPIES) {
    try {
      await submissionPdfBytes(deps, submission, copy);
    } catch (error) {
      deps.report(error, { submissionId, copy, step: 'render PDF on submit' });
    }
  }
}
