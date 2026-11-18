// The rule messages of one field, under it. The region is always rendered so
// screen readers announce a message when it appears (aria-live polite); the
// field points at it with aria-describedby.
import type { RuleAction, RuleResult } from '@/lib/forms/ruleTypes';
import { RuleNotice } from './RuleNotice';

interface FieldNoticesProps {
  id: string;
  results: readonly RuleResult[];
  onAction?: (action: RuleAction) => void;
}

export function FieldNotices({ id, results, onAction }: FieldNoticesProps) {
  return (
    <div id={id} aria-live="polite" className="flex flex-col gap-1 empty:hidden">
      {results.map((result) => (
        <RuleNotice key={`${result.ruleId}:${result.key}`} result={result} onAction={onAction} />
      ))}
    </div>
  );
}

export const noticesIdOf = (fieldId: string): string => `${fieldId}-notices`;
