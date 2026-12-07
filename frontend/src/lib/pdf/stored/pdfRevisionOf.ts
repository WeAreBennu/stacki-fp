// The revision a copy would be rendered from right now. The internal copy
// also depends on the internal (QP only) data, which has its own version.
import type { SupabaseClient } from '@supabase/supabase-js';
import { getInternalData } from '@/lib/submissions/internalDataService';
import type { PdfCopy } from '../types';
import type { PdfRevision, PdfSourceSubmission } from './types';

export async function pdfRevisionOf(
  db: SupabaseClient,
  submission: Pick<PdfSourceSubmission, 'id' | 'version' | 'updated_at'>,
  copy: PdfCopy,
): Promise<PdfRevision> {
  const internalVersion =
    copy === 'internal' ? (await getInternalData(db, submission.id)).version : null;
  return {
    sheetVersion: submission.version,
    sheetUpdatedAt: submission.updated_at,
    internalVersion,
  };
}
