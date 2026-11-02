// Form Renderer Component
// Renders multi-step forms with conditional logic

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { CircleAlert } from 'lucide-react';
import type { FormSchema, FormDraft, EvaluationContext } from '@/lib/forms/types';
import { shouldShowField, shouldShowStep } from '@/lib/forms/conditionalLogic';
import { validateGroupFields } from '@/lib/forms/groupRules';
import { rowErrorsFor } from '@/lib/forms/groupRows';
import { toggleKeyOf } from '@/lib/forms/groupToggles';
import { FieldRenderer } from './FieldRenderer';

interface FormRendererProps {
  schema: FormSchema;
  draft?: FormDraft;
  onSave: (data: Record<string, Record<string, any>>, currentStep: number) => Promise<void>;
  onSubmit: (data: Record<string, Record<string, any>>) => Promise<void>;
  autoSaveInterval?: number; // milliseconds
}

export function FormRenderer({
  schema,
  draft,
  onSave,
  onSubmit,
  autoSaveInterval = 30000, // 30 seconds
}: FormRendererProps) {
  const [currentStep, setCurrentStep] = useState(draft?.current_step || 0);
  const [formData, setFormData] = useState<Record<string, Record<string, any>>>(
    draft?.data || {}
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Auto-save
  useEffect(() => {
    if (!autoSaveInterval) return;

    const timer = setInterval(async () => {
      if (Object.keys(formData).length > 0) {
        await handleSave();
      }
    }, autoSaveInterval);

    return () => clearInterval(timer);
  }, [formData, currentStep, autoSaveInterval]);

  // Get visible steps based on conditions
  const visibleSteps = schema.steps.filter((step, index) => {
    if (index === 0) return true; // First step always visible
    
    const context: EvaluationContext = {
      formData,
      currentStep: index,
    };
    
    return shouldShowStep(step, context);
  });

  const currentStepData = visibleSteps[currentStep];
  
  if (!currentStepData) {
    return (
      <Alert variant="destructive" className="rounded-md border-destructive bg-accent">
        <CircleAlert className="size-4" aria-hidden="true" />
        <AlertDescription>Invalid step</AlertDescription>
      </Alert>
    );
  }

  // Get visible fields for current step
  const context: EvaluationContext = {
    formData,
    currentStep,
    formId: schema.id,
  };

  const visibleFields = currentStepData.fields.filter(field =>
    shouldShowField(field, context)
  );

  const handleFieldChange = (fieldId: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      [currentStepData.id]: {
        ...prev[currentStepData.id],
        [fieldId]: value,
      },
    }));

    // Clear error for this field
    setErrors(prev => {
      const newErrors = { ...prev };
      delete newErrors[fieldId];
      return newErrors;
    });
  };

  const validateStep = (): boolean => {
    const newErrors: Record<string, string> = {};

    for (const field of visibleFields) {
      const value = formData[currentStepData.id]?.[field.id];

      // Required validation
      if (field.validation?.required && !value) {
        newErrors[field.id] = `${field.label} is required`;
        continue;
      }

      // Min/max validation for numbers
      if (field.type === 'number' && value !== undefined && value !== null) {
        const numValue = Number(value);
        if (field.validation?.min !== undefined && numValue < field.validation.min) {
          newErrors[field.id] = `${field.label} must be at least ${field.validation.min}`;
        }
        if (field.validation?.max !== undefined && numValue > field.validation.max) {
          newErrors[field.id] = `${field.label} must be at most ${field.validation.max}`;
        }
      }

      // Pattern validation
      if (field.validation?.pattern && value) {
        const regex = new RegExp(field.validation.pattern);
        if (!regex.test(String(value))) {
          newErrors[field.id] = `${field.label} format is invalid`;
        }
      }
    }

    Object.assign(newErrors, validateGroupFields(visibleFields, formData[currentStepData.id] || {}, formData));
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      await onSave(formData, currentStep);
    } catch (error) {
      console.error('Save error:', error);
    } finally {
      setSaving(false);
    }
  };

  const handleNext = async () => {
    if (!validateStep()) {
      return;
    }

    await handleSave();

    // Next is only offered before the last step.
    setCurrentStep(currentStep + 1);
  };

  // Previous is disabled on the first step.
  const handlePrevious = () => setCurrentStep(currentStep - 1);

  const handleSubmit = async () => {
    if (!validateStep()) {
      return;
    }

    try {
      setSubmitting(true);
      await onSubmit(formData);
    } catch (error) {
      console.error('Submit error:', error);
    } finally {
      setSubmitting(false);
    }
  };

  const progress = ((currentStep + 1) / visibleSteps.length) * 100;

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6">
      {/* Progress bar */}
      <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
        <div
          className="h-2 bg-primary transition-[width] duration-150"
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Step indicator */}
      <div className="text-xs text-muted-foreground">
        Step {currentStep + 1} of {visibleSteps.length}
      </div>

      {/* Form card */}
      <Card className="rounded-lg border-border shadow-none">
        <CardHeader>
          <CardTitle className="text-title-4">{currentStepData.title}</CardTitle>
          {currentStepData.description && (
            <p className="text-sm text-muted-foreground">{currentStepData.description}</p>
          )}
        </CardHeader>

        <CardContent className="flex flex-col gap-6">
          {visibleFields.map(field => (
            <FieldRenderer
              key={field.id}
              field={field}
              value={formData[currentStepData.id]?.[field.id]}
              onChange={(value) => handleFieldChange(field.id, value)}
              error={errors[field.id]}
              rowErrors={rowErrorsFor(errors, field.id)}
              toggleState={formData[currentStepData.id]?.[toggleKeyOf(field.id)]}
              onToggleStateChange={(state) => handleFieldChange(toggleKeyOf(field.id), state)}
              context={context}
            />
          ))}
        </CardContent>

        <CardFooter className="flex justify-between border-t border-border pt-4">
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={handlePrevious}
              disabled={currentStep === 0}
            >
              Previous
            </Button>
          </div>

          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={handleSave}
              disabled={saving}
            >
              {saving ? 'Saving...' : 'Save Draft'}
            </Button>

            {currentStep < visibleSteps.length - 1 ? (
              <Button onClick={handleNext}>
                Next
              </Button>
            ) : (
              <Button onClick={handleSubmit} disabled={submitting}>
                {submitting ? 'Submitting...' : 'Submit'}
              </Button>
            )}
          </div>
        </CardFooter>
      </Card>

      {/* Auto-save indicator */}
      {saving && (
        <div className="text-xs text-muted-foreground">
          Auto-saving...
        </div>
      )}
    </div>
  );
}
