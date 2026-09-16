// Conditional Logic Editor
// Visual rule builder with dropdowns (HubSpot-style)

import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import type { FieldCondition, FormStep, ComparisonOperator, FieldType } from '@/lib/forms/types';

interface ConditionalLogicEditorProps {
  conditions: FieldCondition[] | undefined;
  allSteps: FormStep[];
  currentStepId: string;
  onUpdate: (conditions: FieldCondition[] | undefined) => void;
}

const OPERATORS: { value: ComparisonOperator; label: string; types: FieldType[] }[] = [
  { value: 'eq', label: 'is equal to', types: ['text', 'number', 'email', 'tel', 'date', 'select', 'radio'] },
  { value: 'neq', label: 'is not equal to', types: ['text', 'number', 'email', 'tel', 'date', 'select', 'radio'] },
  { value: 'gt', label: 'is greater than', types: ['number', 'date'] },
  { value: 'gte', label: 'is greater than or equal to', types: ['number', 'date'] },
  { value: 'lt', label: 'is less than', types: ['number', 'date'] },
  { value: 'lte', label: 'is less than or equal to', types: ['number', 'date'] },
  { value: 'in', label: 'is any of', types: ['text', 'select', 'radio', 'checkbox'] },
  { value: 'contains', label: 'contains', types: ['text', 'textarea', 'checkbox'] },
];

export function ConditionalLogicEditor({
  conditions = [],
  allSteps,
  currentStepId,
  onUpdate,
}: ConditionalLogicEditorProps) {
  // Get available fields from previous steps
  const availableFields: { 
    stepId: string; 
    stepTitle: string;
    fieldId: string; 
    fieldLabel: string;
    fieldType: FieldType;
    options?: { value: string; label: string }[];
  }[] = [];
  
  for (const step of allSteps) {
    if (step.id === currentStepId) break;
    
    for (const field of step.fields) {
      availableFields.push({
        stepId: step.id,
        stepTitle: step.title,
        fieldId: field.id,
        fieldLabel: field.label,
        fieldType: field.type,
        options: field.options,
      });
    }
  }

  const addCondition = () => {
    if (availableFields.length === 0) return;
    
    const firstField = availableFields[0];
    const newCondition: FieldCondition = {
      field: `${firstField.stepId}.${firstField.fieldId}`,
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

  const getFieldInfo = (fieldPath: string) => {
    return availableFields.find(f => `${f.stepId}.${f.fieldId}` === fieldPath);
  };

  const getOperatorsForField = (fieldPath: string) => {
    const fieldInfo = getFieldInfo(fieldPath);
    if (!fieldInfo) return OPERATORS;
    
    return OPERATORS.filter(op => op.types.includes(fieldInfo.fieldType));
  };

  if (availableFields.length === 0) {
    return (
      <div className="space-y-2">
        <Label className="text-xs font-semibold">Conditional Logic</Label>
        <div className="text-sm text-gray-500 italic bg-gray-50 p-3 rounded border">
          Add fields to previous steps to create conditional logic
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <Label className="text-xs font-semibold">
          Show this field when
        </Label>
        <Button 
          size="sm" 
          variant="outline" 
          onClick={addCondition}
          className="h-7 text-xs"
        >
          + Add Rule
        </Button>
      </div>

      {(!conditions || conditions.length === 0) && (
        <div className="text-sm text-gray-600 bg-blue-50 p-3 rounded border border-blue-200">
          Always visible • Click "Add Rule" to add conditions
        </div>
      )}

      {conditions && conditions.length > 0 && (
        <div className="text-xs text-gray-600 mb-2">
          All conditions must be true (AND logic)
        </div>
      )}

      {conditions?.map((condition, index) => {
        const fieldInfo = getFieldInfo(condition.field);
        const operators = getOperatorsForField(condition.field);
        const showValueDropdown = fieldInfo?.options && ['eq', 'neq', 'in'].includes(condition.operator);

        return (
          <div key={index} className="bg-white border rounded-lg p-3 space-y-2">
            {/* Condition number */}
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-gray-500">
                Condition {index + 1}
              </span>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => deleteCondition(index)}
                aria-label={`Delete condition ${index + 1}`}
                className="h-6 w-6 p-0 text-red-600 hover:text-red-700 hover:bg-red-50"
              >
                ×
              </Button>
            </div>

            {/* Rule builder */}
            <div className="space-y-2">
              {/* Field selection */}
              <div>
                <Label className="text-xs text-gray-600">Field</Label>
                <Select
                  value={condition.field}
                  onValueChange={(value) => {
                    if (!value) return;
                    
                    const newOperators = getOperatorsForField(value);
                    const currentOpValid = newOperators.some(op => op.value === condition.operator);
                    
                    updateCondition(index, { 
                      ...condition, 
                      field: value,
                      operator: currentOpValid ? condition.operator : newOperators[0].value,
                      value: '',
                    });
                  }}
                >
                  <SelectTrigger className="bg-white text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {availableFields.map((field) => (
                      <SelectItem
                        key={`${field.stepId}.${field.fieldId}`}
                        value={`${field.stepId}.${field.fieldId}`}
                      >
                        <span className="text-xs text-gray-500">{field.stepTitle}</span>
                        {' › '}
                        <span className="font-medium">{field.fieldLabel}</span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Operator selection */}
              <div>
                <Label className="text-xs text-gray-600">Condition</Label>
                <Select
                  value={condition.operator}
                  onValueChange={(value) =>
                    updateCondition(index, { 
                      ...condition, 
                      operator: value as ComparisonOperator,
                      value: '', // Reset value when operator changes
                    })
                  }
                >
                  <SelectTrigger className="bg-white text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {operators.map((op) => (
                      <SelectItem key={op.value} value={op.value}>
                        {op.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Value selection/input */}
              <div>
                <Label className="text-xs text-gray-600">Value</Label>
                {showValueDropdown ? (
                  <Select
                    value={String(condition.value)}
                    onValueChange={(value) =>
                      updateCondition(index, { ...condition, value })
                    }
                  >
                    <SelectTrigger className="bg-white text-sm">
                      <SelectValue placeholder="Select a value..." />
                    </SelectTrigger>
                    <SelectContent>
                      {fieldInfo.options?.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : (
                  <Input
                    value={String(condition.value)}
                    onChange={(e) =>
                      updateCondition(index, { ...condition, value: e.target.value })
                    }
                    placeholder="Enter value..."
                    className="bg-white text-sm"
                    type={fieldInfo?.fieldType === 'number' ? 'number' : 'text'}
                  />
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
