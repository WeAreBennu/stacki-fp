// Form data of a submission, field by field. Repeatable groups render as a
// table; other objects (uploaded file refs) as JSON. In edit mode
// (admin/developer, issue #251), every field type becomes a real input: a
// plain schema-backed form through SubmissionFormDataEditor once its schema
// has loaded, a flow (build sheet) submission through
// SubmissionFlowFormDataEditor once its modules have loaded. Until then
// this falls back to the read-only views below.

import { eyebrow } from '@/components/ui/traveler';
import { GroupRowsTable } from './GroupRowsTable';
import { FlowSubmissionData } from './FlowSubmissionData';
import { SubmissionFormDataEditor } from './SubmissionFormDataEditor';
import { SubmissionFlowFormDataEditor } from './SubmissionFlowFormDataEditor';
import { Value, isGroupRows } from './submissionValue';
import { TOGGLES_SUFFIX } from '@/lib/forms/groupToggles';
import type { FormSchema } from '@/lib/forms/types';
import type { FormDataErrors } from '@/lib/submissions/formDataErrors';
import type { FlowAnswers } from '@/lib/flows/types';
import type { SubmissionWithUser } from '@/lib/submissions/types';

interface SubmissionFormDataProps {
  submission: SubmissionWithUser;
  editable?: boolean;
  schema?: FormSchema | null;
  errors?: FormDataErrors;
  onFieldChange?: (key: string, value: unknown) => void;
  onAnswersChange?: (next: FlowAnswers) => void;
}

export function SubmissionFormData({
  submission,
  editable,
  schema,
  errors,
  onFieldChange,
  onAnswersChange,
}: SubmissionFormDataProps) {
  if (submission.flow_sections) {
    if (editable && submission.flow_edit_modules && onAnswersChange) {
      return (
        <SubmissionFlowFormDataEditor
          submission={submission}
          modules={submission.flow_edit_modules}
          errors={errors}
          onAnswersChange={onAnswersChange}
        />
      );
    }
    return <FlowSubmissionData sections={submission.flow_sections} warnings={submission.rule_warnings} />;
  }
  // A flow submission whose sections did not load stays read-only: its answers
  // are an envelope the plain form editor cannot read.
  if (editable && schema && !submission.module_revisions) {
    return (
      <SubmissionFormDataEditor
        submission={submission}
        schema={schema}
        errors={errors}
        onFieldChange={onFieldChange ?? (() => {})}
      />
    );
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
