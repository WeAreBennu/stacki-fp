// Form Builder Component
// Visual form schema editor for developers
// Split view: builder on left, live preview on right

import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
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
      {/* Header */}
      <div className="border-b bg-white px-6 py-4">
        <FormBuilderHeader
          isEdit={!!formId}
          saving={saving}
          onSave={saveForm}
          onCancel={() => window.history.back()}
        />

        {/* Messages */}
        {success && (
          <Alert className="bg-green-50 border-green-200 mt-4">
            <AlertDescription className="text-green-900">
              Form saved successfully!
            </AlertDescription>
          </Alert>
        )}

        {error && (
          <Alert className="bg-red-50 border-red-200 mt-4">
            <AlertDescription className="text-red-900">{error}</AlertDescription>
          </Alert>
        )}
      </div>

      {/* Split View */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left: Builder */}
        <div className="w-1/2 overflow-y-auto border-r bg-gray-50 p-6 space-y-6">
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

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold">Form Steps</h2>
              <Button onClick={addStep}>Add Step</Button>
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
          </div>
        </div>

        {/* Right: Live Preview */}
        <div className="w-1/2 overflow-y-auto bg-white p-6">
          <div className="sticky top-0 bg-white pb-4 mb-4 border-b z-10">
            <h2 className="text-2xl font-bold">Live Preview</h2>
            <p className="text-sm text-gray-600">
              Changes update in real-time
            </p>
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
