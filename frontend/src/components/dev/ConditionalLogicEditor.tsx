// Conditional Logic Editor
// Add showIf conditions to fields and steps

import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import type { FieldCondition, FormStep, ComparisonOperator } from '@/lib/forms/types';

interface ConditionalLogicEditorProps {
  conditions: FieldCondition[] | undefined;
  allSteps: FormStep[];
  currentStepId: string;
  onUpdate: (conditions: FieldCondition[] | undefined) => void;
}

const OPERATORS: { value: ComparisonOperator; label: string }[] = [
  { value: 'eq', label: 'equals' },
  { value: 'neq', label: 'not equals' },
  { value: 'gt', label: 'greater than' },
  { value: 'gte', label: 'greater than or equal' },
  { value: 'lt', label: 'less than' },
  { value: 'lte', label: 'less than or equal' },
  { value: 'in', label: 'is one of' },
  { value: 'contains', label: 'contains' },
];

export function ConditionalLogicEditor({
  conditions = [],
  allSteps,
  currentStepId,
  onUpdate,
}: ConditionalLogicEditorProps) {
  // Get available fields from previous steps
  const availableFields: { stepId: string; fieldId: string; label: string }[] = [];
  
  for (const step of allSteps) {
    if (step.id === currentStepId) break; // Only previous steps
    
    for (const field of step.fields) {
      availableFields.push({
        stepId: step.id,
        fieldId: field.id,
        label: `${step.title} > ${field.label}`,
      });
    }
  }

  const addCondition = () => {
    const newCondition: FieldCondition = {
      field: availableFields[0]?.stepId + '.' + availableFields[0]?.fieldId || '',
      operator: 'eq',
      value: '',
    };
    onUpdate([...(conditions || []), newCondition]);
  };

  const updateCondition = (index: number, updated: FieldCondition) => {
    const newConditions = [...(conditions || [])];
    newConditions[index] = updated;
    onUpdate(newConditions);
  };

  const deleteCondition = (index: number) => {
    const newConditions = (conditions || []).filter((_, i) => i !== index);
    onUpdate(newConditions.length > 0 ? newConditions : undefined);
  };

  if (availableFields.length === 0) {
    return (
      <div className="text-sm text-gray-500 italic">
        No fields available from previous steps
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <Label className="text-xs font-semibold">
          Show only if (all conditions must be true)
        </Label>
        <Button size="sm" variant="outline" onClick={addCondition}>
          Add Condition
        </Button>
      </div>

      {(!conditions || conditions.length === 0) && (
        <div className="text-sm text-gray-500 italic">
          Always visible (no conditions)
        </div>
      )}

      {conditions?.map((condition, index) => (
        <div key={index} className="flex gap-2 items-end">
          <div className="flex-1">
            <Label className="text-xs">Field</Label>
            <Select
              value={condition.field}
              onValueChange={(value) =>
                updateCondition(index, { ...condition, field: value })
              }
            >
              <SelectTrigger className="bg-white text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {availableFields.map((field) => (
                  <SelectItem
                    key={`${field.stepId}.${field.fieldId}`}
                    value={`${field.stepId}.${field.fieldId}`}
                  >
                    {field.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="w-32">
            <Label className="text-xs">Operator</Label>
            <Select
              value={condition.operator}
              onValueChange={(value) =>
                updateCondition(index, { ...condition, operator: value as ComparisonOperator })
              }
            >
              <SelectTrigger className="bg-white text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {OPERATORS.map((op) => (
                  <SelectItem key={op.value} value={op.value}>
                    {op.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex-1">
            <Label className="text-xs">Value</Label>
            <Input
              value={String(condition.value)}
              onChange={(e) =>
                updateCondition(index, { ...condition, value: e.target.value })
              }
              placeholder="Value"
              className="bg-white text-xs"
            />
          </div>

          <Button
            size="sm"
            variant="outline"
            onClick={() => deleteCondition(index)}
            className="text-red-600"
          >
            ×
          </Button>
        </div>
      ))}
    </div>
  );
}
