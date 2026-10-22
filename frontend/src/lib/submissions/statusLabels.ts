// How a submission status reads on screen.

import type { SubmissionStatus } from './types';

export const STATUS_LABELS: Record<SubmissionStatus, string> = {
  submitted: 'Submitted',
  under_review: 'Under review',
  approved: 'Approved',
  rejected: 'Rejected',
  draft: 'Draft',
};
