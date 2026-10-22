// A submission status as a small mono label in its status colour, as on a
// stamped traveler. Every colour meets WCAG AA on paper and sheet.

import { STATUS_LABELS } from '@/lib/submissions/statusLabels';
import type { SubmissionStatus } from '@/lib/submissions/types';
import { cn } from '@/lib/utils';

export const STATUS_TEXT: Record<SubmissionStatus, string> = {
  submitted: 'text-info',
  under_review: 'text-warning',
  approved: 'text-success',
  rejected: 'text-destructive',
  draft: 'text-muted-foreground',
};

export function StatusMark({ status, className }: { status: SubmissionStatus; className?: string }) {
  return (
    <span className={cn('font-mono text-xs font-medium uppercase tracking-wider', STATUS_TEXT[status], className)}>
      {STATUS_LABELS[status]}
    </span>
  );
}
