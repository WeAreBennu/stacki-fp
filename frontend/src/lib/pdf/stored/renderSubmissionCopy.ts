// Renders one copy of a submission with the existing PDF pipeline. The
// internal copy shows the internal (QP only) fields and the review block;
// the customer copy never does (#121).
import type { SupabaseClient } from '@supabase/supabase-js';
import { getInternalData } from '@/lib/submissions/internalDataService';
import { loadBrandAssets } from '../brandAssets';
import { buildPdfInput } from '../buildPdfInput';
import { CLIENT_AUDIENCE, loadSubmissionSections, type SectionsAudience } from '../loadSubmissionSections';
import { renderSubmissionPdf } from '../renderSubmissionPdf';
import { lookupReviewerEmail } from '../reviewerEmail';
import type { PdfCopy } from '../types';
import type { PdfSourceSubmission } from './types';

async function audienceOf(db: SupabaseClient, submissionId: string, copy: PdfCopy): Promise<SectionsAudience> {
  if (copy === 'customer') return CLIENT_AUDIENCE;
  return { kind: 'staff', internal: (await getInternalData(db, submissionId)).data };
}

export async function renderSubmissionCopy(
  db: SupabaseClient,
  submission: PdfSourceSubmission,
  copy: PdfCopy,
): Promise<Uint8Array> {
  const sections = await loadSubmissionSections(submission, await audienceOf(db, submission.id, copy));
  const reviewedByEmail = copy === 'internal' ? await lookupReviewerEmail(submission.reviewed_by) : null;
  const input = buildPdfInput(submission, sections, copy, reviewedByEmail);
  return renderSubmissionPdf(input, await loadBrandAssets());
}
