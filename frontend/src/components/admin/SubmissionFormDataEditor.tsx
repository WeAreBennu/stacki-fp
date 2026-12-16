// Every field type editable, for an approved edit request or a plain admin
// correction (#251): one StepFields per visible step, reusing the same
// field rendering the client-facing form uses, so selects, checkboxes,
// group rows, toggles and unit fields all become real inputs here too.

import { eyebrow } from '@/components/ui/traveler';
import { StepFields } from '@/components/forms/StepFields';
import { shouldShowStep } from '@/lib/forms/conditionalLogic';
import type { EvaluationContext, FormSchema } from '@/lib/forms/types';
import { stepErrors, type FormDataErrors } from '@/lib/submissions/formDataErrors';
import type { SubmissionWithUser } from '@/lib/submissions/types';

const NO_ERRORS: FormDataErrors = {};

interface SubmissionFormDataEditorProps {
  submission: SubmissionWithUser;
  schema: FormSchema;
  errors?: FormDataErrors;
  onFieldChange: (key: string, value: unknown) => void;
}

export function SubmissionFormDataEditor({ submission, schema, errors = NO_ERRORS, onFieldChange }: SubmissionFormDataEditorProps) {
  const formData = submission.form_data || {};

  return (
    <div className="space-y-6">
      {schema.steps.map((step, index) => {
        const context: EvaluationContext = { formData, currentStep: index, formId: submission.id };
        if (!shouldShowStep(step, context)) return null;

        return (
          <div key={step.id} className="space-y-2">
            <p className={eyebrow}>{step.title}</p>
            <StepFields
              step={step}
              stepData={formData[step.id] ?? {}}
              errors={stepErrors(errors, step.id)}
              onFieldChange={(fieldId, value) => onFieldChange(`${step.id}.${fieldId}`, value)}
              context={context}
              layout="stack"
              idPrefix={step.id}
            />
          </div>
        );
      })}
    </div>
  );
}
