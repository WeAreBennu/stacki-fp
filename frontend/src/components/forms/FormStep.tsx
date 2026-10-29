// Renders one step's fields, filtered by conditional visibility

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { FormStep as FormStepType, EvaluationContext } from '@/lib/forms/types';
import { shouldShowField } from '@/lib/forms/conditionalLogic';
import { rowErrorsFor } from '@/lib/forms/groupRows';
import { toggleKeyOf } from '@/lib/forms/groupToggles';
import { FieldRenderer } from './FieldRenderer';

interface FormStepProps {
  step: FormStepType;
  stepData: Record<string, any>;
  errors: Record<string, string>;
  onFieldChange: (fieldId: string, value: any) => void;
  context: EvaluationContext;
}

export function FormStep({ step, stepData, errors, onFieldChange, context }: FormStepProps) {
  const visibleFields = step.fields.filter(field => shouldShowField(field, context));

  return (
    <Card className="rounded-lg border-border shadow-none">
      <CardHeader>
        <CardTitle className="text-title-4">{step.title}</CardTitle>
        {step.description && (
          <p className="text-sm text-muted-foreground">{step.description}</p>
        )}
      </CardHeader>

      <CardContent className="flex flex-col gap-6">
        {visibleFields.map(field => (
          <FieldRenderer
            key={field.id}
            field={field}
            value={stepData[field.id]}
            onChange={value => onFieldChange(field.id, value)}
            error={errors[field.id]}
            rowErrors={rowErrorsFor(errors, field.id)}
            toggleState={stepData[toggleKeyOf(field.id)]}
            onToggleStateChange={(state) => onFieldChange(toggleKeyOf(field.id), state)}
            context={context}
          />
        ))}
      </CardContent>
    </Card>
  );
}
