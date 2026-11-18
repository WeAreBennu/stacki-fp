// The rule checks still failing anywhere in the order that do not block
// (QP review flags and warnings), listed on the last page above Submit so the
// client sees them before sending (stands in for the review screen, #129).
// QP sees them with the submission.
import { TriangleAlert } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { RuleNotice } from '@/components/forms/RuleNotice';
import type { FlowWarning } from '@/lib/flows/validateFlowSubmission';

interface SubmitWarningsProps {
  warnings: readonly FlowWarning[];
  titleOf: (section: FlowWarning['section']) => string;
}

export function SubmitWarnings({ warnings, titleOf }: SubmitWarningsProps) {
  if (warnings.length === 0) return null;
  return (
    <Alert>
      <TriangleAlert aria-hidden="true" className="text-warning" />
      <AlertTitle>Please check before you submit</AlertTitle>
      <AlertDescription>
        <p>You can still submit. QP will review anything marked for review.</p>
        <ul className="flex flex-col gap-1">
          {warnings.map((w) => (
            <li key={`${w.section}:${w.ruleId}:${w.key}`} className="flex flex-wrap items-center gap-1">
              <span className="text-xs font-semibold">{titleOf(w.section)}: </span>
              <RuleNotice result={w} />
            </li>
          ))}
        </ul>
      </AlertDescription>
    </Alert>
  );
}
