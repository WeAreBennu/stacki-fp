// The one place the public API gets a submission's internal (staff) PDF.
// Today it renders the PDF on demand with the same helpers as the staff
// route (pages/api/submissions/[id]/pdf.ts, ?copy=internal). Once PDFs are
// stored on submit, only this function changes to read the stored file.

import type { SupabaseClient } from '@supabase/supabase-js';
import {
  buildPdfInput,
  loadBrandAssets,
  loadSubmissionSections,
  lookupReviewerEmail,
  pdfFilename,
  renderSubmissionPdf,
} from '@/lib/pdf';
import { getInternalData } from '@/lib/submissions/internalDataService';
import type { Submission } from '@/lib/submissions/types';

export interface StaffPdf {
  bytes: Uint8Array;
  filename: string;
}

export async function staffPdf(db: SupabaseClient, submission: Submission): Promise<StaffPdf> {
  const internal = (await getInternalData(db, submission.id)).data;
  const sections = await loadSubmissionSections(submission, { kind: 'staff', internal });
  const reviewedByEmail = await lookupReviewerEmail(submission.reviewed_by);
  const input = buildPdfInput(submission, sections, 'internal', reviewedByEmail);
  const bytes = await renderSubmissionPdf(input, await loadBrandAssets());
  return { bytes, filename: pdfFilename(submission.document_number ?? null, 'internal') };
}
