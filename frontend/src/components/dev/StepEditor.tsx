// Step Editor Component
// Edit a single form step with fields

import { useState, type ReactNode } from 'react';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { ChevronDown, ChevronRight, ChevronUp, Plus } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { eyebrow } from '@/components/ui/traveler';
import type { FormStep, FormField } from '@/lib/forms/types';
import { FieldEditor } from './FieldEditor';
import { ConditionalLogicEditor } from './ConditionalLogicEditor';
import { HelpEditor, withHelp } from './HelpEditor';
import { InternalToggle } from './InternalToggle';
import { setInternal } from '@/lib/forms/internalFields';
import { StepRulesEditor } from './StepRulesEditor';
import { collectFieldIds, createNewField } from '@/lib/forms/fieldUtils';
import { stepUsages, usagesOf, type FieldReference } from '@/lib/forms/fieldReferences';
import { DeleteBlocked } from './UsedByList';
import { SwitchOffToggle, setDisabled } from './SwitchOffToggle';
import { EmptyStepDropZone } from './EmptyStepDropZone';
import { SortableItem } from './SortableItem';
import { fieldDragId } from '@/lib/forms/reorder';

interface StepEditorProps {
  step: FormStep;
  stepNumber: number;
  totalSteps: number;
  allSteps: FormStep[];
  onUpdate: (step: FormStep) => void;
  onDelete: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  dragHandle?: ReactNode;
  onMoveFieldToStep?: (fieldIndex: number, targetStepId: string) => void;
  // Reads of this module's fields from other sections of the build sheet (#123).
  flowUsages?: (stepId: string, fieldId: string) => FieldReference[];
}

const NO_FLOW_USAGES = () => [];

export function StepEditor({
  step,
  stepNumber,
  totalSteps,
  allSteps,
  onUpdate,
  onDelete,
  onMoveUp,
  onMoveDown,
  dragHandle,
  onMoveFieldToStep,
  flowUsages = NO_FLOW_USAGES,
}: StepEditorProps) {
  const [expanded, setExpanded] = useState(true);
  const [deleteBlocked, setDeleteBlocked] = useState<FieldReference[]>([]);

  const usedBy = (fieldId: string) => [...usagesOf(allSteps, step.id, fieldId), ...flowUsages(step.id, fieldId)];
  // A step is in use when anything outside it reads one of its fields.
  const tryDeleteStep = () => {
    const usages = [
      ...stepUsages(allSteps, step),
      ...step.fields.flatMap((field) => flowUsages(step.id, field.id)),
    ];
    if (usages.length > 0) setDeleteBlocked(usages);
    else onDelete();
  };

  const updateField = (index: number, field: FormField) => {
    const newFields = [...step.fields];
    newFields[index] = field;
    onUpdate({ ...step, fields: newFields });
  };

  const addField = () => {
    onUpdate({ ...step, fields: [...step.fields, createNewField(allSteps)] });
  };

  // Every other field id in the whole form: drop only this field's own
  // occurrence, so a real duplicate elsewhere is still flagged.
  const formIds = collectFieldIds(allSteps);
  const takenIdsFor = (id: string) => {
    const others = [...formIds];
    const own = others.indexOf(id);
    if (own >= 0) others.splice(own, 1);
    return others;
  };

  const deleteField = (index: number) => {
    onUpdate({
      ...step,
      fields: step.fields.filter((_, i) => i !== index),
    });
  };

  const moveField = (index: number, direction: 'up' | 'down') => {
    const newIndex = direction === 'up' ? index - 1 : index + 1;
    if (newIndex < 0 || newIndex >= step.fields.length) return;

    const newFields = [...step.fields];
    [newFields[index], newFields[newIndex]] = [newFields[newIndex], newFields[index]];
    onUpdate({ ...step, fields: newFields });
  };

  return (
    <Card className="shadow-none">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            {dragHandle}
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={() => setExpanded(!expanded)}
              aria-expanded={expanded}
              aria-label={expanded ? `Collapse step ${stepNumber}` : `Expand step ${stepNumber}`}
              className="text-muted-foreground hover:text-foreground"
            >
              {expanded ? (
                <ChevronDown className="size-4" aria-hidden="true" />
              ) : (
                <ChevronRight className="size-4" aria-hidden="true" />
              )}
            </Button>
            <CardTitle className="truncate">
              Step {stepNumber}
              {step.title && <span className="font-normal text-muted-foreground"> · {step.title}</span>}
            </CardTitle>
          </div>
          <div className="flex gap-1">
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              className="cursor-pointer"
              onClick={onMoveUp}
              disabled={stepNumber === 1}
              aria-label="Move step up"
              title="Move step up"
            >
              <ChevronUp className="size-4" aria-hidden="true" />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              className="cursor-pointer"
              onClick={onMoveDown}
              disabled={stepNumber === totalSteps}
              aria-label="Move step down"
              title="Move step down"
            >
              <ChevronDown className="size-4" aria-hidden="true" />
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={tryDeleteStep}
              disabled={totalSteps === 1}
            >
              Delete
            </Button>
          </div>
        </div>
      </CardHeader>

      {deleteBlocked.length > 0 && (
        <div className="px-6 pb-3">
          <DeleteBlocked what="step" usages={deleteBlocked} />
        </div>
      )}

      {expanded && (
        <CardContent className="space-y-6">
          <SwitchOffToggle
            id={`step-${step.id}-disabled`}
            of="step"
            checked={!!step.disabled}
            onChange={(disabled) => onUpdate(setDisabled(step, disabled))}
          />

          {/* Step Metadata */}
          <div className="space-y-4">
            <div>
              <Label htmlFor={`step-${step.id}-title`}>
                Step title
                <span className="ml-0.5 text-destructive" aria-hidden="true">*</span>
              </Label>
              <Input
                id={`step-${step.id}-title`}
                value={step.title}
                onChange={(e) => onUpdate({ ...step, title: e.target.value })}
                placeholder="e.g., Service selection"
              />
            </div>
            <div>
              <Label htmlFor={`step-${step.id}-description`}>Description</Label>
              <Textarea
                id={`step-${step.id}-description`}
                value={step.description || ''}
                onChange={(e) => onUpdate({ ...step, description: e.target.value })}
                placeholder="Brief description of this step"
                rows={2}
              />
            </div>
            <HelpEditor
              idBase={`step-${step.id}`}
              textLabel="Section help"
              help={step.help}
              onChange={(help) => onUpdate(withHelp(step, help))}
            />
          </div>

          <div className="mt-4">
            <InternalToggle
              id={`step-${step.id}-internal`}
              of="step"
              checked={!!step.internal}
              onChange={(internal) => onUpdate(setInternal(step, internal))}
            />
          </div>

          {/* Conditional Logic for Step */}
          {stepNumber > 1 && (
            <div className="mt-4 border-t border-border pt-4">
              <ConditionalLogicEditor
                conditions={step.showIf}
                allSteps={allSteps.slice(0, stepNumber - 1)}
                currentStepId={step.id}
                onUpdate={(conditions) => onUpdate({ ...step, showIf: conditions })}
              />
            </div>
          )}

          {/* Fields */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className={eyebrow}>Fields</h3>
              <Button size="sm" onClick={addField}>
                <Plus className="size-4" aria-hidden="true" />
                Add field
              </Button>
            </div>

            <SortableContext
              items={step.fields.map((field) => fieldDragId(step.id, field.id))}
              strategy={verticalListSortingStrategy}
            >
              {step.fields.length === 0 ? (
                <EmptyStepDropZone stepId={step.id} />
              ) : (
                <div className="space-y-3">
                  {step.fields.map((field, index) => (
                    <SortableItem
                      key={index}
                      id={fieldDragId(step.id, field.id)}
                      handleLabel={`Drag field ${index + 1}${field.label ? `: ${field.label}` : ''}`}
                    >
                      {(handle) => (
                        <FieldEditor
                          field={field}
                          fieldNumber={index + 1}
                          totalFields={step.fields.length}
                          allSteps={allSteps}
                          takenIds={takenIdsFor(field.id)}
                          usedBy={usedBy(field.id)}
                          currentStepId={step.id}
                          dragHandle={handle}
                          onMoveToStep={
                            onMoveFieldToStep ? (targetStepId) => onMoveFieldToStep(index, targetStepId) : undefined
                          }
                          onUpdate={(updatedField) => updateField(index, updatedField)}
                          onDelete={() => deleteField(index)}
                          onMoveUp={() => moveField(index, 'up')}
                          onMoveDown={() => moveField(index, 'down')}
                        />
                      )}
                    </SortableItem>
                  ))}
                </div>
              )}
            </SortableContext>
          </div>

          <StepRulesEditor
            step={step}
            allSteps={allSteps}
            onUpdate={(rules) => onUpdate({ ...step, rules: rules.length > 0 ? rules : undefined })}
          />
        </CardContent>
      )}
    </Card>
  );
}
