// Where a copy lives inside the private submission-pdfs bucket. Keyed by the
// submission id: storage paths never reach a page URL, the routes stream
// the bytes themselves.
import type { PdfCopy } from '../types';

export const SUBMISSION_PDF_BUCKET = 'submission-pdfs';

export function storedPdfPath(submissionId: string, copy: PdfCopy): string {
  return `${submissionId}/${copy}.pdf`;
}
