// GET /api/v1/submissions/{reference}: the staff view of one submission,
// with its internal (QP only) answers. Null when no submission has that
// reference.

import type { SupabaseClient } from '@supabase/supabase-js';
import { getInternalData } from '@/lib/submissions/internalDataService';
import { lookupNames } from './lookupNames';
import type { ApiSubmission } from './schemas';
import { findSubmissionRow } from './submissionRows';
import { toApiSubmission } from './toApiSubmission';

export async function getApiSubmission(db: SupabaseClient, reference: string): Promise<ApiSubmission | null> {
  const row = await findSubmissionRow(db, reference);
  if (!row) return null;

  const [names, internal] = await Promise.all([
    lookupNames(db, { userIds: [row.user_id, row.reviewed_by], companyIds: [row.company_id] }),
    getInternalData(db, row.id),
  ]);
  return toApiSubmission(row, names, internal.data);
}
