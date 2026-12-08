// Form data of a submission, field by field. Repeatable groups render as a
// table; other objects (uploaded file refs) as JSON. Flow submissions render
// by section instead. In edit mode (admin/developer, issue #251) a scalar
// value becomes an input; group rows and flow sections stay read-only here -
// too complex to edit safely field-by-field outside the real form.

import { eyebrow } from '@/components/ui/traveler';
import { GroupRowsTable } from './GroupRowsTable';
import { FlowSubmissionData } from './FlowSubmissionData';
import { FormInput } from '@/components/forms/FormInput';
import { Value, isGroupRows } from './submissionValue';
import { TOGGLES_SUFFIX } from '@/lib/forms/groupToggles';
import type { SubmissionWithUser } from '@/lib/submissions/types';

interface SubmissionFormDataProps {
  submission: SubmissionWithUser;
  editable?: boolean;
  onFieldChange?: (key: string, value: string | number) => void;
}

export function SubmissionFormData({ submission, editable, onFieldChange }: SubmissionFormDataProps) {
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
            ) : editable && (value === null || typeof value !== 'object') ? (
              <FormInput
                label={label.replace(/_/g, ' ')}
                name={key}
                type={typeof value === 'number' ? 'number' : 'text'}
                value={value === null ? '' : (value as string | number)}
                onChange={(next) => onFieldChange?.(key, next)}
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
