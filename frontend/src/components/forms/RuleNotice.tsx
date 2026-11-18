// One cross-field rule message: an error or a QP review flag (crimson), or a
// warning (amber), led by its icon, with the rule's action as a link button
// when the page can carry it out.
import { CircleAlert, TriangleAlert } from 'lucide-react';
import type { RuleAction, RuleResult } from '@/lib/forms/ruleTypes';
import { cn } from '@/lib/utils';

interface RuleNoticeProps {
  result: Pick<RuleResult, 'severity' | 'message' | 'action'>;
  onAction?: (action: RuleAction) => void;
}

const TONE = {
  error: { Icon: CircleAlert, text: 'text-destructive', prefix: 'Error:' },
  review: { Icon: CircleAlert, text: 'text-destructive', prefix: 'Needs QP review:' },
  warning: { Icon: TriangleAlert, text: 'text-warning', prefix: 'Warning:' },
} as const;

export function RuleNotice({ result, onAction }: RuleNoticeProps) {
  const { Icon, text, prefix } = TONE[result.severity];
  const action = result.action;
  return (
    <p className={cn('flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold', text)}>
      <Icon className="size-4 shrink-0" aria-hidden="true" />
      <span className="sr-only">{prefix}</span>
      <span>{result.message}</span>
      {action && onAction && (
        <button
          type="button"
          onClick={() => onAction(action)}
          className="min-h-11 rounded-sm text-foreground underline underline-offset-4 hover:no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:min-h-0"
        >
          {action.label}
        </button>
      )}
    </p>
  );
}
