// Renders one build sheet section (a module's steps) with the form engine.
// Next validates the current step; on the last visible step it calls onDone.

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { CardFooter } from '@/components/ui/card';
import { FormStep } from '@/components/forms/FormStep';
import type { EvaluationContext } from '@/lib/forms/types';
import { shouldShowField, shouldShowStep } from '@/lib/forms/conditionalLogic';
import { validateStepFields } from '@/lib/forms/stepValidation';
import { validateGroupFields } from '@/lib/forms/groupRules';
import type { Section, StepData } from '@/lib/flows/types';

interface FlowSectionProps {
  section: Section;
  formId: string;
  data: StepData;
  step: number;
  onChange(data: StepData): void;
  onStepChange(step: number): void;
  onBack(): void;
  onDone(): void;
  isFirst: boolean;
  isLast: boolean;
  submitting: boolean;
}

export function FlowSection({
  section, formId, data, step, onChange, onStepChange, onBack, onDone,
  isFirst, isLast, submitting,
}: FlowSectionProps) {
  const [errors, setErrors] = useState<Record<string, string>>({});

  const context: EvaluationContext = { formData: data, currentStep: step, formId, scope: section.scope };
  const visible = section.steps.filter((s, i) => i === 0 || shouldShowStep(s, context));
  const index = Math.min(Math.max(step, 0), Math.max(visible.length - 1, 0));
  const current = visible[index];
  const onLastStep = visible.length === 0 || index === visible.length - 1;
  const stepData = current ? data[current.id] ?? {} : {};
  const heading = section.build ? `${section.build.name}: ${section.title}` : section.title;

  const handleFieldChange = (stepId: string, fieldId: string, value: unknown) => {
    onChange({ ...data, [stepId]: { ...data[stepId], [fieldId]: value } });
    setErrors(prev => {
      const next = { ...prev };
      delete next[fieldId];
      return next;
    });
  };

  const handleNext = () => {
    if (!current) return onDone();
    const fields = current.fields.filter(field => shouldShowField(field, context));
    const found = {
      ...validateStepFields(fields, stepData).errors,
      ...validateGroupFields(fields, stepData, data),
    };
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    if (onLastStep) return onDone();
    setErrors({});
    onStepChange(index + 1);
  };

  const handleBack = () => {
    setErrors({});
    if (index > 0) onStepChange(index - 1);
    else onBack();
  };

  const nextLabel = isLast && onLastStep ? (submitting ? 'Submitting...' : 'Submit') : 'Next';

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <h2 className="text-xl font-semibold">{heading}</h2>

      {current ? (
        <FormStep
          step={current}
          stepData={stepData}
          errors={errors}
          onFieldChange={(fieldId, value) => handleFieldChange(current.id, fieldId, value)}
          context={context}
        />
      ) : (
        <p className="text-sm text-muted-foreground">Nothing to fill in here.</p>
      )}

      <CardFooter className="flex justify-between px-0">
        <Button variant="outline" onClick={handleBack} disabled={isFirst && index === 0}>
          Back
        </Button>
        <Button onClick={handleNext} disabled={submitting}>
          {nextLabel}
        </Button>
      </CardFooter>
    </div>
  );
}
