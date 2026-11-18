// The rule warnings a client went past at submit, shown to QP under the
// section they belong to. Read-only: no actions.
import { RuleNotice } from '@/components/forms/RuleNotice';
import type { FlowWarning } from '@/lib/flows/validateFlowSubmission';

export function RuleWarningsList({ warnings }: { warnings: readonly FlowWarning[] }) {
  if (warnings.length === 0) return null;
  return (
    <ul aria-label="Warnings at submit" className="mb-2 flex flex-col gap-1">
      {warnings.map((warning) => (
        <li key={`${warning.ruleId}:${warning.key}`}>
          <RuleNotice result={warning} />
        </li>
      ))}
    </ul>
  );
}
