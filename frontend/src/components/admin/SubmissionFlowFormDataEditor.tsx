// Every field of a flow (build sheet) submission editable (#251): the same
// resolved sections the client-facing wizard renders, fed through the same
// StepFields the non-flow editor uses. The "services" section has no steps
// (its build-type/service choices are a different, structural edit, not a
// plain field edit) and so renders nothing here, by design.

import { eyebrow } from '@/components/ui/traveler';
import { StepFields } from '@/components/forms/StepFields';
import { pageSteps, type PageStep } from '@/lib/flows/pageSteps';
import { setSectionData } from '@/lib/flows/answers';
import type { FlowAnswers, Section } from '@/lib/flows/types';
import type { SubmissionWithUser } from '@/lib/submissions/types';

const NO_ERRORS: Record<string, string> = {};

interface SubmissionFlowFormDataEditorProps {
  submission: SubmissionWithUser;
  sections: Section[];
  onAnswersChange: (next: FlowAnswers) => void;
}

function withAnswer(answers: FlowAnswers, entry: PageStep, fieldId: string, value: unknown): FlowAnswers {
  const stepId = entry.step.id;
  const data = { ...entry.data, [stepId]: { ...entry.data[stepId], [fieldId]: value } };
  return setSectionData(answers, entry.section.path, data);
}

export function SubmissionFlowFormDataEditor({ submission, sections, onAnswersChange }: SubmissionFlowFormDataEditorProps) {
  const answers = submission.form_data as FlowAnswers;
  const steps = pageSteps({ key: 'start', title: '', group: 'start', sections }, answers, 'build-sheet');

  return (
    <div className="space-y-6">
      {steps.map((entry) => (
        <div key={entry.key} className="space-y-2">
          <p className={eyebrow}>
            {entry.section.build ? `${entry.section.build.name}: ` : ''}
            {entry.step.title}
          </p>
          <StepFields
            step={entry.step}
            stepData={entry.data[entry.step.id] ?? {}}
            errors={NO_ERRORS}
            onFieldChange={(fieldId, value) => onAnswersChange(withAnswer(answers, entry, fieldId, value))}
            context={entry.context}
            layout="stack"
          />
        </div>
      ))}
    </div>
  );
}
