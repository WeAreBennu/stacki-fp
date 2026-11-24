// Flags each submission in an admin list with whether it has a pending
// client edit request (issue #88), for the pending-request indicator.

import { pendingEditRequestSubmissionIds } from '@/lib/editRequests/editRequestService';
import type { SubmissionWithUser } from './types';

export async function annotatePendingEditRequests(
  submissions: SubmissionWithUser[]
): Promise<SubmissionWithUser[]> {
  const pending = await pendingEditRequestSubmissionIds(submissions.map((s) => s.id));
  if (pending.size === 0) return submissions;

  return submissions.map((submission) => ({
    ...submission,
    pending_edit_request: pending.has(submission.id),
  }));
}
