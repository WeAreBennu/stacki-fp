// Form Builder Component
// Visual form schema editor for developers
// Split view: builder on left, live preview on right

import { CircleAlert, CircleCheck, Plus } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { eyebrow } from '@/components/ui/traveler';
import type { FormStep } from '@/lib/forms/types';
import { FormBuilderHeader } from './FormBuilderHeader';
import { FormMetadata } from './FormMetadata';
import { StepEditor } from './StepEditor';
import { FormPreview } from './FormPreview';
import { useFormBuilder } from './useFormBuilder';
import { generateUniqueId } from '@/lib/forms/fieldUtils';

interface FormBuilderProps {
  formId?: string;
  initialKind?: 'form' | 'module';
}

export function FormBuilder({ formId, initialKind = 'form' }: FormBuilderProps) {
  const {
    name,
    description,
    documentNumber,
    documentRevision,
    steps,
    saving,
    error,
    success,
    setName,
    setDescription,
    setDocumentNumber,
    setDocumentRevision,
    setSteps,
    setError,
    saveForm,
  } = useFormBuilder(formId, initialKind);

  const addStep = () => {
    const newStep: FormStep = {
      id: generateUniqueId('step'),
      title: `Step ${steps.length + 1}`,
      description: '',
      fields: [],
    };
    setSteps([...steps, newStep]);
  };

  const updateStep = (index: number, updatedStep: FormStep) => {
    const newSteps = [...steps];
    newSteps[index] = updatedStep;
    setSteps(newSteps);
  };

  const deleteStep = (index: number) => {
    if (steps.length === 1) {
      setError('Cannot delete the last step');
      return;
    }
    setSteps(steps.filter((_, i) => i !== index));
  };

  const moveStep = (index: number, direction: 'up' | 'down') => {
    const newIndex = direction === 'up' ? index - 1 : index + 1;
    if (newIndex < 0 || newIndex >= steps.length) return;

    const newSteps = [...steps];
    [newSteps[index], newSteps[newIndex]] = [newSteps[newIndex], newSteps[index]];
    setSteps(newSteps);
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col">
      {/* Header. No rule of its own: the page header inside closes with one. */}
      <div className="bg-card px-6 py-4 lg:px-8">
        <FormBuilderHeader
          isEdit={!!formId}
          saving={saving}
          onSave={saveForm}
          onCancel={() => window.history.back()}
          deleteForm={formId ? { id: formId, name } : undefined}
        />

        {/* Messages */}
        {success && (
          <Alert variant="success" className="mt-4">
            <CircleCheck className="size-4" aria-hidden="true" />
            <AlertDescription>Form saved.</AlertDescription>
          </Alert>
        )}

        {error && (
          <Alert variant="destructive" className="mt-4">
            <CircleAlert className="size-4" aria-hidden="true" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
      </div>

      {/* Split View */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left: Builder */}
        <div className="w-1/2 min-w-0 overflow-y-auto bg-background p-6 space-y-6">
          <FormMetadata
            name={name}
            description={description}
            documentNumber={documentNumber}
            documentRevision={documentRevision}
            onNameChange={setName}
            onDescriptionChange={setDescription}
            onDocumentNumberChange={setDocumentNumber}
            onDocumentRevisionChange={setDocumentRevision}
          />

          <section className="space-y-4" aria-labelledby="form-steps-heading">
            <div className="flex items-center justify-between">
              <h2 id="form-steps-heading" className={eyebrow}>Steps</h2>
              <Button size="sm" onClick={addStep}>
                <Plus className="size-4" aria-hidden="true" />
                Add step
              </Button>
            </div>

            {steps.map((step, index) => (
              <StepEditor
                key={step.id}
                step={step}
                stepNumber={index + 1}
                totalSteps={steps.length}
                allSteps={steps}
                onUpdate={(updatedStep) => updateStep(index, updatedStep)}
                onDelete={() => deleteStep(index)}
                onMoveUp={() => moveStep(index, 'up')}
                onMoveDown={() => moveStep(index, 'down')}
              />
            ))}
          </section>
        </div>

        {/* Right: Live Preview */}
        <div className="w-1/2 min-w-0 overflow-y-auto border-l border-border bg-card p-6">
          <div className="sticky top-0 z-10 mb-4 border-b border-border bg-card pb-3">
            <h2 className={eyebrow}>Live preview</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">Changes update as you type.</p>
          </div>

          <FormPreview
            schema={{
              id: formId || 'preview',
              slug: 'preview',
              name,
              description,
              version: 1,
              steps,
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
              created_by: 'current-user',
            }}
          />
        </div>
      </div>
    </div>
  );
}
