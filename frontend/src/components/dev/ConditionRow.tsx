// A single condition (field/operator/value) within a conditional logic rule group

import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import type { FieldCondition, ComparisonOperator } from '@/lib/forms/types';
import {
  OPERATORS,
  fieldPath,
  firstValidOperator,
  isOperatorValidForType,
  operatorsForType,
  type AvailableField,
} from './conditionalLogicShared';

interface ConditionRowProps {
  index: number;
  condition: FieldCondition;
  availableFields: AvailableField[];
  onUpdate: (condition: FieldCondition) => void;
  onDelete: () => void;
}

export function ConditionRow({ index, condition, availableFields, onUpdate, onDelete }: ConditionRowProps) {
  const fieldInfo = availableFields.find(f => fieldPath(f) === condition.field);
  const hasOptions = (fieldInfo?.options?.length ?? 0) > 0;
  const operators = fieldInfo ? operatorsForType(fieldInfo.fieldType, hasOptions) : OPERATORS;
  const isBooleanCheckbox = fieldInfo?.fieldType === 'checkbox' && !hasOptions;
  const showValueDropdown = hasOptions && ['eq', 'neq', 'in'].includes(condition.operator);
  const isRegex = condition.operator === 'regex';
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
              const newField = availableFields.find(f => fieldPath(f) === value)!;
              const newHasOptions = (newField.options?.length ?? 0) > 0;
              const currentOpValid = isOperatorValidForType(newField.fieldType, condition.operator, newHasOptions);
              onUpdate({
                ...condition,
                field: value,
                operator: currentOpValid
                  ? condition.operator
                  : firstValidOperator(newField.fieldType, newHasOptions) ?? condition.operator,
                value: '',
              });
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
            <p role="alert" className="text-xs text-red-600 mt-1">
              Saved operator is not valid for this field type. Choose a condition above.
            </p>
          )}
        </div>

        <div>
          <Label className="text-xs text-gray-600">Value</Label>
          {isBooleanCheckbox ? (
            <Select
              value={String(condition.value)}
              onValueChange={value => onUpdate({ ...condition, value: value === 'true' })}
            >
              <SelectTrigger className="bg-white text-sm" aria-label="Value">
                <SelectValue placeholder="Select a value..." />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="true">True</SelectItem>
                <SelectItem value="false">False</SelectItem>
              </SelectContent>
            </Select>
          ) : showValueDropdown ? (
            <Select value={String(condition.value)} onValueChange={value => onUpdate({ ...condition, value })}>
              <SelectTrigger className="bg-white text-sm" aria-label="Value">
                <SelectValue placeholder="Select a value..." />
              </SelectTrigger>
              <SelectContent>
                {fieldInfo?.options?.map(option => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : (
            <Input
              value={String(condition.value)}
              onChange={e => onUpdate({ ...condition, value: e.target.value })}
              placeholder={isRegex ? 'e.g., ^[A-Z0-9]+$' : 'Enter value...'}
              aria-label="Value"
              className={isRegex ? 'bg-white text-sm font-mono' : 'bg-white text-sm'}
              type={fieldInfo?.fieldType === 'number' ? 'number' : 'text'}
            />
          )}
        </div>
      </div>
    </div>
  );
}
