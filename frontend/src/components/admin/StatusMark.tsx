// A submission status as a Badge in its status colour, as on a stamped
// traveler. Every status variant meets WCAG AA on paper and card.

import { Badge } from '@/components/ui/badge';
import { STATUS_LABELS } from '@/lib/submissions/statusLabels';
import type { SubmissionStatus } from '@/lib/submissions/types';

export const STATUS_VARIANT = {
  submitted: 'info',
  under_review: 'warning',
  approved: 'success',
  rejected: 'danger',
  draft: 'muted',
} as const satisfies Record<SubmissionStatus, string>;

export function StatusMark({ status, className }: { status: SubmissionStatus; className?: string }) {
  return (
    <Badge variant={STATUS_VARIANT[status]} className={className}>
      {STATUS_LABELS[status]}
    </Badge>
  );
}
