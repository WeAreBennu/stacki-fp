// A submission status as a stamped mark: the status word in Fira Mono caps
// with a 6px dot in the same colour, never a colour chip alone. Every colour
// meets WCAG AA on the page and on a card.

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

// Shared look for every word-plus-dot mark (status, audit action, strength).
// Size is the mark token (11.2px) written as a length so cn() keeps it beside a colour.
export const markClass =
  'inline-flex items-center gap-1 whitespace-nowrap font-mono text-[11.2px] font-medium uppercase tracking-[0.05em]';

export function MarkDot() {
  return <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-current" />;
}

export function StatusMark({ status, className }: { status: SubmissionStatus; className?: string }) {
  return (
    <span className={cn(markClass, STATUS_TEXT[status], className)}>
      <MarkDot />
      {STATUS_LABELS[status]}
    </span>
  );
}
