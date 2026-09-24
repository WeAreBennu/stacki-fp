// Step Editor Component
// Edit a single form step with fields

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import type { FormStep, FormField } from '@/lib/forms/types';
import { FieldEditor } from './FieldEditor';
import { ConditionalLogicEditor } from './ConditionalLogicEditor';
import { collectFieldIds, createNewField } from '@/lib/forms/fieldUtils';

interface StepEditorProps {
  step: FormStep;
  stepNumber: number;
  totalSteps: number;
  allSteps: FormStep[];
  onUpdate: (step: FormStep) => void;
  onDelete: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
}

export function StepEditor({
  step,
  stepNumber,
  totalSteps,
  allSteps,
  onUpdate,
  onDelete,
  onMoveUp,
  onMoveDown,
}: StepEditorProps) {
  const [expanded, setExpanded] = useState(true);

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
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4 flex-1">
            <button
              onClick={() => setExpanded(!expanded)}
              className="text-gray-500 hover:text-gray-700"
            >
              {expanded ? '▼' : '▶'}
            </button>
            <div className="flex-1">
              <CardTitle>Step {stepNumber}</CardTitle>
            </div>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={onMoveUp}
              disabled={stepNumber === 1}
            >
              ↑
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={onMoveDown}
              disabled={stepNumber === totalSteps}
            >
              ↓
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={onDelete}
              disabled={totalSteps === 1}
              className="text-red-600 hover:text-red-700"
            >
              Delete
            </Button>
          </div>
        </div>
      </CardHeader>

      {expanded && (
        <CardContent className="space-y-6">
          {/* Step Metadata */}
          <div className="space-y-4">
            <div>
              <Label htmlFor={`step-${step.id}-title`}>Step Title *</Label>
              <Input
                id={`step-${step.id}-title`}
                value={step.title}
                onChange={(e) => onUpdate({ ...step, title: e.target.value })}
                placeholder="e.g., Service Selection"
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
          </div>

          {/* Conditional Logic for Step */}
          {stepNumber > 1 && (
            <div className="mt-4 pt-4 border-t">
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
              <h3 className="text-lg font-semibold">Fields</h3>
              <Button size="sm" onClick={addField}>
                Add Field
              </Button>
            </div>

            {step.fields.length === 0 ? (
              <div className="text-center py-8 text-gray-500 border-2 border-dashed rounded-lg">
                No fields yet. Click "Add Field" to get started.
              </div>
            ) : (
              <div className="space-y-3">
                {step.fields.map((field, index) => (
                  <FieldEditor
                    key={index}
                    field={field}
                    fieldNumber={index + 1}
                    totalFields={step.fields.length}
                    allSteps={allSteps}
                    takenIds={takenIdsFor(field.id)}
                    currentStepId={step.id}
                    onUpdate={(updatedField) => updateField(index, updatedField)}
                    onDelete={() => deleteField(index)}
                    onMoveUp={() => moveField(index, 'up')}
                    onMoveDown={() => moveField(index, 'down')}
                  />
                ))}
              </div>
            )}
          </div>
        </CardContent>
      )}
    </Card>
  );
}
