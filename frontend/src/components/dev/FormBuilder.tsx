// Form Builder Component
// Visual form schema editor for developers
// Split view: builder on left, live preview on right

import { useState } from 'react';
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy } from '@dnd-kit/sortable';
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
import { BuilderDragOverlay } from './BuilderDragOverlay';
import { SortableItem } from './SortableItem';
import { builderCollisionDetection, createDndAnnouncements } from './builderDnd';
import { activeSteps } from '@/lib/forms/activeSchema';
import { generateUniqueId } from '@/lib/forms/fieldUtils';
import { moveFieldBetweenSteps, reorderSteps, resolveDragEnd, stepDragId } from '@/lib/forms/reorder';

interface FormBuilderProps {
  formId: string;
}

export function FormBuilder({ formId }: FormBuilderProps) {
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
    flowUsages,
  } = useFormBuilder(formId);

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

  const [activeDragId, setActiveDragId] = useState<string | null>(null);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const moveStep = (index: number, direction: 'up' | 'down') => {
    const newIndex = direction === 'up' ? index - 1 : index + 1;
    const next = reorderSteps(steps, index, newIndex);
    if (next !== steps) setSteps(next);
  };

  const moveFieldToStep = (sourceStepId: string, fieldIndex: number, targetStepId: string) => {
    const next = moveFieldBetweenSteps(steps, sourceStepId, fieldIndex, targetStepId, Number.MAX_SAFE_INTEGER);
    if (next !== steps) setSteps(next);
  };

  const handleDragStart = ({ active }: DragStartEvent) => {
    setActiveDragId(String(active.id));
  };

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    setActiveDragId(null);
    const next = resolveDragEnd(steps, String(active.id), over ? String(over.id) : null);
    if (next) setSteps(next);
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col">
      {/* Header. No rule of its own: the page header inside closes with one. */}
      <div className="bg-card px-6 py-4 lg:px-8">
        <FormBuilderHeader
          form={{ id: formId, name }}
          saving={saving}
          onSave={saveForm}
          onCancel={() => window.history.back()}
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

            <DndContext
              sensors={sensors}
              collisionDetection={builderCollisionDetection}
              accessibility={{ announcements: createDndAnnouncements(steps) }}
              onDragStart={handleDragStart}
              onDragCancel={() => setActiveDragId(null)}
              onDragEnd={handleDragEnd}
            >
              <SortableContext items={steps.map((step) => stepDragId(step.id))} strategy={verticalListSortingStrategy}>
                <div className="space-y-4">
                  {steps.map((step, index) => (
                    <SortableItem
                      key={step.id}
                      id={stepDragId(step.id)}
                      handleLabel={`Drag step ${index + 1}${step.title ? `: ${step.title}` : ''}`}
                      highlightOnOver
                    >
                      {(handle) => (
                        <StepEditor
                          step={step}
                          stepNumber={index + 1}
                          totalSteps={steps.length}
                          allSteps={steps}
                          dragHandle={handle}
                          onMoveFieldToStep={(fieldIndex, targetStepId) =>
                            moveFieldToStep(step.id, fieldIndex, targetStepId)
                          }
                          onUpdate={(updatedStep) => updateStep(index, updatedStep)}
                          onDelete={() => deleteStep(index)}
                          onMoveUp={() => moveStep(index, 'up')}
                          onMoveDown={() => moveStep(index, 'down')}
                          flowUsages={flowUsages}
                        />
                      )}
                    </SortableItem>
                  ))}
                </div>
              </SortableContext>
              <DragOverlay>{activeDragId && <BuilderDragOverlay steps={steps} activeId={activeDragId} />}</DragOverlay>
            </DndContext>
          </section>
        </div>

        {/* Right: Live Preview */}
        <div className="w-1/2 min-w-0 overflow-y-auto border-l border-border bg-card p-6">
          <div className="sticky top-0 z-10 mb-4 border-b border-border bg-card pb-3">
            <h2 className={eyebrow}>Live preview</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">Changes update as you type.</p>
          </div>

          <FormPreview formId={formId} steps={activeSteps(steps)} />
        </div>
      </div>
    </div>
  );
}
