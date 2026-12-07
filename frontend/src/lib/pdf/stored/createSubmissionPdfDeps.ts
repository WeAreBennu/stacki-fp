// Wires submissionPdfBytes to the real world: Supabase storage and tables
// (service-role client), the existing renderer, the system clock and
// logger plus Sentry. Call it at the top of a route, never deeper.
import type { SupabaseClient } from '@supabase/supabase-js';
import { pdfRevisionOf } from './pdfRevisionOf';
import { renderSubmissionCopy } from './renderSubmissionCopy';
import { reportPdfFailure } from './reportPdfFailure';
import { createSubmissionPdfStore } from './submissionPdfStore';
import type { SubmissionPdfDeps } from './types';

export function createSubmissionPdfDeps(db: SupabaseClient): SubmissionPdfDeps {
  return {
    store: createSubmissionPdfStore(db),
    revisionOf: (submission, copy) => pdfRevisionOf(db, submission, copy),
    render: (submission, copy) => renderSubmissionCopy(db, submission, copy),
    now: () => new Date(),
    report: reportPdfFailure,
  };
}
