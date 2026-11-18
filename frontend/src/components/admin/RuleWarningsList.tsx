// The rule checks a client went past at submit (QP review flags and
// warnings), shown to QP under the section they belong to, plus the flag at
// the top of a submission that needs QP review. Read-only: no actions.
import { CircleAlert } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { RuleNotice } from '@/components/forms/RuleNotice';
import type { FlowWarning } from '@/lib/flows/validateFlowSubmission';

export function RuleWarningsList({ warnings }: { warnings: readonly FlowWarning[] }) {
  if (warnings.length === 0) return null;
  return (
    <ul aria-label="Checks at submit" className="mb-2 flex flex-col gap-1">
      {warnings.map((warning) => (
        <li key={`${warning.ruleId}:${warning.key}`}>
          <RuleNotice result={warning} />
        </li>
      ))}
    </ul>
  );
}

export function ReviewFlag({ warnings }: { warnings: readonly FlowWarning[] }) {
  const count = warnings.filter((w) => w.severity === 'review').length;
  if (count === 0) return null;
  return (
    <Alert variant="destructive">
      <CircleAlert aria-hidden="true" />
      <AlertTitle>Needs QP review</AlertTitle>
      <AlertDescription>
        {count === 1 ? '1 check' : `${count} checks`} failed when this build sheet was submitted. They are listed under their sections.
      </AlertDescription>
    </Alert>
  );
}
