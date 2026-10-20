// A single condition (field/operator/value) within a conditional logic rule group

import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { FieldCondition, ComparisonOperator } from '@/lib/forms/types';
import { isCheckboxGroup } from '@/lib/forms/fieldUtils';
import {
  OPERATORS,
  fieldPath,
  isOperatorValidForType,
  operatorsForType,
  resolveConditionForFieldChange,
  type AvailableField,
} from './conditionalLogicShared';
import { ConditionValueInput } from './ConditionValueInput';

interface ConditionRowProps {
  index: number;
  condition: FieldCondition;
  availableFields: AvailableField[];
  onUpdate: (condition: FieldCondition) => void;
  onDelete: () => void;
}

export function ConditionRow({ index, condition, availableFields, onUpdate, onDelete }: ConditionRowProps) {
  const fieldInfo = availableFields.find(f => fieldPath(f) === condition.field);
  const hasOptions = fieldInfo != null && isCheckboxGroup({ type: fieldInfo.fieldType, options: fieldInfo.options });
  const operators = fieldInfo ? operatorsForType(fieldInfo.fieldType, hasOptions) : OPERATORS;
  const isBooleanCheckbox = fieldInfo?.fieldType === 'checkbox' && !hasOptions;
  const hasInvalidOperator =
    fieldInfo != null && !isOperatorValidForType(fieldInfo.fieldType, condition.operator, hasOptions);

  return (
    <div className="bg-white border rounded-lg p-3 space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-gray-500">Condition {index + 1}</span>
        <Button
          size="sm"
          variant="ghost"
          onClick={onDelete}
          aria-label={`Delete condition ${index + 1}`}
          className="h-6 w-6 p-0 text-red-600 hover:text-red-700 hover:bg-red-50"
        >
          ×
        </Button>
      </div>

      <div className="space-y-2">
        <div>
          <Label className="text-xs text-gray-600">Field</Label>
          <Select
            value={condition.field}
            onValueChange={value => {
              if (!value) return;
              onUpdate(resolveConditionForFieldChange(condition, value, availableFields));
            }}
          >
            <SelectTrigger className="bg-white text-sm" aria-label="Field">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {availableFields.map(field => (
                <SelectItem key={fieldPath(field)} value={fieldPath(field)}>
                  <span className="text-xs text-gray-500">{field.stepTitle}</span>
                  {' › '}
                  <span className="font-medium">{field.fieldLabel}</span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div>
          <Label className="text-xs text-gray-600">Condition</Label>
          <Select
            value={condition.operator}
            onValueChange={value =>
              onUpdate({ ...condition, operator: value as ComparisonOperator, value: '' })
            }
          >
            <SelectTrigger className="bg-white text-sm" aria-label="Condition">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {operators.map(op => (
                <SelectItem key={op.value} value={op.value}>
                  {op.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {hasInvalidOperator && (
            <p aria-live="polite" className="text-xs text-red-600 mt-1">
              Saved operator is not valid for this field type. Choose a condition above.
            </p>
          )}
        </div>

        <ConditionValueInput
          value={condition.value}
          operator={condition.operator}
          fieldInfo={fieldInfo}
          isBooleanCheckbox={!!isBooleanCheckbox}
          onChange={value => onUpdate({ ...condition, value })}
        />
      </div>
    </div>
  );
}
