// Form Preview Component
// Shows the module being edited as the build sheet renders it: every visible
// step under its own heading, fields in two columns (the StepFields layer the
// flow runner uses). Answers stay in this component and are never saved.
//
// The runner gives every step the flow scope (start, furnished, wafer prep
// and the build's meta and modules), which conditions and formulas read via
// start.*, build.meta.* and build.<module>.*. The builder has no build sheet
// answers, so the preview uses the scope of an empty build sheet: every
// scoped reference resolves to "unanswered", as on a fresh build sheet.

import { useState } from 'react';
import { Info } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { StepFields } from '@/components/forms/StepFields';
import { shouldShowStep } from '@/lib/forms/conditionalLogic';
import { emptyAnswers } from '@/lib/flows/answers';
import { buildScope } from '@/lib/flows/scope';
import type { EvaluationContext, FormStep } from '@/lib/forms/types';

type PreviewData = Record<string, Record<string, unknown>>;

interface FormPreviewProps {
  formId: string;
  steps: FormStep[];
}

interface PreviewStep {
  step: FormStep;
  context: EvaluationContext;
}

const NO_ERRORS: Record<string, string> = {};
const PREVIEW_SCOPE = buildScope(emptyAnswers());

// The first step always shows, as in the build sheet runner.
function visibleSteps(steps: FormStep[], formData: PreviewData, formId: string): PreviewStep[] {
  return steps
    .map((step, index) => ({ step, context: { formData, currentStep: index, formId, scope: PREVIEW_SCOPE } }))
    .filter((entry, index) => index === 0 || shouldShowStep(entry.step, entry.context));
}

function withAnswer(data: PreviewData, stepId: string, fieldId: string, value: unknown): PreviewData {
  return { ...data, [stepId]: { ...data[stepId], [fieldId]: value } };
}

export function FormPreview({ formId, steps }: FormPreviewProps) {
  const [formData, setFormData] = useState<PreviewData>({});

  return (
    <div className="flex flex-col gap-6">
      <Alert role="note">
        <Info className="size-4" aria-hidden="true" />
        <AlertDescription>
          <strong className="font-semibold">Preview mode:</strong> this is how the module shows in the build sheet.
          Answers here are not saved.
        </AlertDescription>
      </Alert>

      {visibleSteps(steps, formData, formId).map(({ step, context }) => (
        <section key={step.id} aria-labelledby={`preview-${step.id}-title`} className="flex flex-col gap-4">
          <div>
            <h3 id={`preview-${step.id}-title`} className="text-title-4">{step.title}</h3>
            {step.description && <p className="text-sm text-muted-foreground">{step.description}</p>}
          </div>
          <StepFields
            step={step}
            stepData={formData[step.id] ?? {}}
            errors={NO_ERRORS}
            onFieldChange={(fieldId, value) => setFormData((prev) => withAnswer(prev, step.id, fieldId, value))}
            context={context}
            layout="columns"
          />
        </section>
      ))}
    </div>
  );
}
