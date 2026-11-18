// Form data of a submission, field by field. Repeatable groups render as a
// table; other objects (uploaded file refs) as JSON. Flow submissions render
// by section instead.

import { eyebrow } from '@/components/ui/traveler';
import { GroupRowsTable } from './GroupRowsTable';
import { FlowSubmissionData } from './FlowSubmissionData';
import { Value, isGroupRows } from './submissionValue';
import { TOGGLES_SUFFIX } from '@/lib/forms/groupToggles';
import type { SubmissionWithUser } from '@/lib/submissions/types';

export function SubmissionFormData({ submission }: { submission: SubmissionWithUser }) {
  if (submission.flow_sections) {
    return <FlowSubmissionData sections={submission.flow_sections} warnings={submission.rule_warnings} />;
  }
  // Group row toggles are stored as "<group>__toggles" next to the group.
  const toggleStates = new Map<string, Record<string, unknown>>();
  for (const [stepId, stepData] of Object.entries(submission.form_data || {})) {
    for (const [fieldId, state] of Object.entries(stepData ?? {})) {
      if (fieldId.endsWith(TOGGLES_SUFFIX) && state && typeof state === 'object') {
        toggleStates.set(`${stepId}.${fieldId.slice(0, -TOGGLES_SUFFIX.length)}`, state as Record<string, unknown>);
      }
    }
  }
  const rows = Object.entries(submission.form_data || {}).flatMap(([stepId, stepData]) =>
    stepData && typeof stepData === 'object' && !Array.isArray(stepData)
      ? Object.entries(stepData)
          .filter(([fieldId]) => !fieldId.endsWith(TOGGLES_SUFFIX))
          .map(([fieldId, value]) => ({ key: `${stepId}.${fieldId}`, label: fieldId, value }))
      : [{ key: stepId, label: stepId, value: stepData }]
  );

  return (
    <div className="divide-y divide-border border-y-2 border-border-strong">
      {rows.map(({ key, label, value }) => (
        <div key={key} className="py-2.5">
          <p className={eyebrow}>{label.replace(/_/g, ' ')}</p>
          <div className="mt-1">
            {isGroupRows(value) ? (
              <GroupRowsTable
                label={label}
                rows={value}
                toggles={toggleStates.get(key)}
                toggleLabels={submission.toggle_labels?.[key]}
              />
            ) : (
              <Value value={value} />
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
