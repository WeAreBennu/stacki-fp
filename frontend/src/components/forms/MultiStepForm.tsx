// Multi-step form
// Composes navigation, draft persistence, progress, and per-step rendering

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { CardFooter } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { CircleAlert } from 'lucide-react';
import type { FormSchema, FormDraft, EvaluationContext } from '@/lib/forms/types';
import { validateStepFields } from '@/lib/forms/stepValidation';
import { validateGroupFields } from '@/lib/forms/groupRules';
import { shouldShowField } from '@/lib/forms/conditionalLogic';
import { useMultiStep } from './useMultiStep';
import { useFormDraft } from './useFormDraft';
import { FormProgress } from './FormProgress';
import { FormStep } from './FormStep';

interface MultiStepFormProps {
  schema: FormSchema;
  draft?: FormDraft;
  onSubmit: (data: Record<string, Record<string, any>>) => Promise<void>;
  autoSaveInterval?: number;
}

export function MultiStepForm({ schema, draft, onSubmit, autoSaveInterval = 30000 }: MultiStepFormProps) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const formDraft = useFormDraft(schema.id, draft, autoSaveInterval);
  const multiStep = useMultiStep(schema.steps, formDraft.formData, draft?.current_step);

  const context: EvaluationContext = {
    formData: formDraft.formData,
    currentStep: multiStep.currentStep,
    formId: schema.id,
  };
  const stepData = formDraft.formData[multiStep.currentStepData.id] || {};

  const handleFieldChange = (fieldId: string, value: any) => {
    formDraft.setFieldValue(multiStep.currentStepData.id, fieldId, value);
    setErrors(prev => {
      const next = { ...prev };
      delete next[fieldId];
      return next;
    });
  };

  const validateCurrentStep = () => {
    const visible = multiStep.currentStepData.fields.filter(field => shouldShowField(field, context));
    const result = validateStepFields(visible, stepData);
    const all = { ...result.errors, ...validateGroupFields(visible, stepData, context.formData) };
    setErrors(all);
    return Object.keys(all).length === 0;
  };

  const handleNext = async () => {
    if (!validateCurrentStep()) return;
    await formDraft.saveNow();
    multiStep.goNext();
    formDraft.setCurrentStep(multiStep.currentStep + 1);
  };

  const handlePrevious = () => {
    multiStep.goPrevious();
    formDraft.setCurrentStep(Math.max(0, multiStep.currentStep - 1));
  };

  const handleSubmit = async () => {
    if (!validateCurrentStep()) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      await onSubmit(formDraft.formData);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Failed to submit form');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6">
      <FormProgress currentStep={multiStep.currentStep} totalSteps={multiStep.visibleSteps.length} />

      <FormStep
        step={multiStep.currentStepData}
        stepData={stepData}
        errors={errors}
        onFieldChange={handleFieldChange}
        context={context}
      />

      {submitError && (
        <Alert variant="destructive" className="rounded-md border-destructive bg-accent">
          <CircleAlert className="size-4" aria-hidden="true" />
          <AlertDescription>{submitError}</AlertDescription>
        </Alert>
      )}

      <CardFooter className="flex justify-between border-t border-border px-0 pt-4 pb-0">
        <Button variant="outline" onClick={handlePrevious} disabled={multiStep.isFirstStep}>
          Previous
        </Button>

        <div className="flex gap-2">
          <Button variant="outline" onClick={formDraft.saveNow} disabled={formDraft.saving}>
            {formDraft.saving ? 'Saving...' : 'Save Draft'}
          </Button>

          {multiStep.isLastStep ? (
            <Button onClick={handleSubmit} disabled={submitting}>
              {submitting ? 'Submitting...' : 'Submit'}
            </Button>
          ) : (
            <Button onClick={handleNext}>Next</Button>
          )}
        </div>
      </CardFooter>
    </div>
  );
}
