// Renders one step's fields, filtered by conditional visibility

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { FormStep as FormStepType, EvaluationContext } from '@/lib/forms/types';
import { StepFields } from './StepFields';
import { HelpContent } from './HelpContent';

interface FormStepProps {
  step: FormStepType;
  stepData: Record<string, any>;
  errors: Record<string, string>;
  onFieldChange: (fieldId: string, value: any) => void;
  context: EvaluationContext;
  uploadsDisabled?: boolean;
  uploadsDisabledReason?: string;
}

export function FormStep({
  step,
  stepData,
  errors,
  onFieldChange,
  context,
  uploadsDisabled,
  uploadsDisabledReason,
}: FormStepProps) {
  return (
    <Card className="rounded-lg border-border shadow-none">
      <CardHeader>
        <CardTitle className="text-title-4">{step.title}</CardTitle>
        {step.description && (
          <p className="text-sm text-muted-foreground">{step.description}</p>
        )}
        {step.help && <HelpContent help={step.help} />}
      </CardHeader>

      <CardContent>
        <StepFields
          step={step}
          stepData={stepData}
          errors={errors}
          onFieldChange={onFieldChange}
          context={context}
          layout="stack"
          uploadsDisabled={uploadsDisabled}
          uploadsDisabledReason={uploadsDisabledReason}
        />
      </CardContent>
    </Card>
  );
}
