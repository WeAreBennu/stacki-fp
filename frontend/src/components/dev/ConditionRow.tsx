// A single condition (field/operator/value) within a conditional logic rule group.
// A group field gets row controls instead: any row, every row, or a sum.

import { X } from 'lucide-react';
import { eyebrow } from '@/components/ui/traveler';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { FieldCondition, GroupCondition, ComparisonOperator } from '@/lib/forms/types';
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
import { ConditionAggregateFields } from './ConditionAggregateFields';

interface ConditionRowProps {
  index: number;
  condition: FieldCondition | GroupCondition;
  availableFields: AvailableField[];
  onUpdate: (condition: FieldCondition | GroupCondition) => void;
  onDelete: () => void;
}

// A group condition on the first column of the group, any row, equal to "".
function defaultGroupCondition(group: AvailableField): GroupCondition {
  return {
    field: fieldPath(group),
    aggregate: { kind: 'anyRow', child: group.children?.[0]?.id ?? '' },
    operator: 'eq',
    value: '',
  };
}

export function ConditionRow({ index, condition, availableFields, onUpdate, onDelete }: ConditionRowProps) {
  const fieldInfo = availableFields.find(f => fieldPath(f) === condition.field);
  const isGroupField = fieldInfo?.fieldType === 'group';
  const plain = condition as FieldCondition;
  const hasOptions = fieldInfo != null && isCheckboxGroup({ type: fieldInfo.fieldType, options: fieldInfo.options });
  const operators = fieldInfo ? operatorsForType(fieldInfo.fieldType, hasOptions) : OPERATORS;
  const isBooleanCheckbox = fieldInfo?.fieldType === 'checkbox' && !hasOptions;
  const hasInvalidOperator =
    fieldInfo != null && !isGroupField && !isOperatorValidForType(fieldInfo.fieldType, condition.operator as ComparisonOperator, hasOptions);

  const pickField = (value: string) => {
    const target = availableFields.find(f => fieldPath(f) === value);
    if (target?.fieldType === 'group') {
      onUpdate(defaultGroupCondition(target));
      return;
    }
    onUpdate(resolveConditionForFieldChange(plain, value, availableFields));
  };

  return (
    <div className="space-y-2 rounded-lg border border-border bg-card p-3">
      <div className="flex items-center justify-between">
        <span className={eyebrow}>Condition {index + 1}</span>
        <Button
          size="icon-sm"
          variant="ghost"
          onClick={onDelete}
          aria-label={`Delete condition ${index + 1}`}
          className="text-muted-foreground hover:text-destructive"
        >
          <X className="size-4" aria-hidden="true" />
        </Button>
      </div>

      <div className="grid gap-2 sm:grid-cols-[1.2fr_1fr_1fr] sm:items-start">
        <div>
          <Label className="text-xs text-muted-foreground">Field</Label>
          <Select
            value={condition.field}
            onValueChange={value => {
              if (!value) return;
              pickField(value);
            }}
          >
            <SelectTrigger className="w-full bg-card text-sm" aria-label="Field">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {availableFields.map(field => (
                <SelectItem key={fieldPath(field)} value={fieldPath(field)}>
                  <span className="text-xs text-muted-foreground">{field.stepTitle}</span>
                  {' › '}
                  <span className="font-medium">{field.fieldLabel}</span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {isGroupField && fieldInfo ? (
          <ConditionAggregateFields
            condition={condition as GroupCondition}
            group={fieldInfo}
            onUpdate={onUpdate}
          />
        ) : (
          <>
            <div>
              <Label className="text-xs text-muted-foreground">Condition</Label>
              <Select
                value={plain.operator}
                onValueChange={value =>
                  onUpdate({ ...plain, operator: value as ComparisonOperator, value: '' })
                }
              >
                <SelectTrigger className="w-full bg-card text-sm" aria-label="Condition">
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
                <p aria-live="polite" className="mt-1 text-xs font-semibold text-destructive">
                  Saved operator is not valid for this field type. Choose a condition above.
                </p>
              )}
            </div>

            <ConditionValueInput
              value={plain.value}
              operator={plain.operator}
              fieldInfo={fieldInfo}
              isBooleanCheckbox={!!isBooleanCheckbox}
              onChange={value => onUpdate({ ...plain, value })}
            />
          </>
        )}
      </div>
    </div>
  );
}
