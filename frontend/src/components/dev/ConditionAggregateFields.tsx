// The rule, column, operator and value controls for a group condition:
// "any row", "every row", or "sum of column" compared with a value.

import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { ComparisonOperator, GroupAggregate, GroupCondition } from '@/lib/forms/types';
import { OPERATORS, operatorsForType, type AvailableField } from './conditionalLogicShared';
import { ConditionValueInput } from './ConditionValueInput';

const RULES: { value: GroupAggregate['kind']; label: string }[] = [
  { value: 'anyRow', label: 'Any row matches' },
  { value: 'allRows', label: 'Every row matches' },
  { value: 'sumOf', label: 'Sum of column' },
];

const SUM_OPERATORS: ComparisonOperator[] = ['eq', 'gt', 'gte', 'lt', 'lte'];

interface ConditionAggregateFieldsProps {
  condition: GroupCondition;
  group: AvailableField;
  onUpdate: (condition: GroupCondition) => void;
}

export function ConditionAggregateFields({ condition, group, onUpdate }: ConditionAggregateFieldsProps) {
  const children = group.children ?? [];
  const kind = condition.aggregate.kind;
  const child = children.find((c) => c.id === condition.aggregate.child) ?? children[0];
  const operators =
    kind === 'sumOf'
      ? OPERATORS.filter((op) => SUM_OPERATORS.includes(op.value))
      : child
        ? operatorsForType(child.fieldType, !!child.options?.length)
        : OPERATORS;

  // "eq" is strict: a sum, or a number column, is compared with a number.
  const numeric = kind === 'sumOf' || child?.fieldType === 'number';
  const toValue = (value: unknown) => (numeric && typeof value === 'string' && value !== '' ? Number(value) : value);

  const setAggregate = (aggregate: GroupCondition['aggregate'], extra: Partial<GroupCondition> = {}) =>
    onUpdate({ ...condition, aggregate, ...extra });

  return (
    <>
      <div>
        <Label className="text-xs text-muted-foreground">Rule</Label>
        <Select
          value={kind}
          onValueChange={(value) => {
            const nextKind = value as GroupAggregate['kind'];
            const operatorOk = nextKind !== 'sumOf' || SUM_OPERATORS.includes(condition.operator);
            setAggregate(
              { kind: nextKind, child: child?.id ?? '' } as GroupAggregate,
              { operator: operatorOk ? condition.operator : 'eq', value: '' }
            );
          }}
        >
          <SelectTrigger className="bg-card text-sm" aria-label="Rule">
            <SelectValue>{RULES.find((rule) => rule.value === kind)?.label}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            {RULES.map((rule) => (
              <SelectItem key={rule.value} value={rule.value}>
                {rule.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div>
        <Label className="text-xs text-muted-foreground">Column</Label>
        <Select
          value={child?.id ?? ''}
          onValueChange={(childId) => setAggregate({ kind, child: childId } as GroupAggregate, { value: '' })}
        >
          <SelectTrigger className="bg-card text-sm" aria-label="Column">
            <SelectValue placeholder="Choose a column">{child?.label}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            {children.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div>
        <Label className="text-xs text-muted-foreground">Condition</Label>
        <Select
          value={condition.operator}
          onValueChange={(value) => onUpdate({ ...condition, operator: value as ComparisonOperator, value: '' })}
        >
          <SelectTrigger className="bg-card text-sm" aria-label="Condition">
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

      <ConditionValueInput
        value={condition.value}
        operator={condition.operator}
        fieldInfo={
          child
            ? { stepId: group.stepId, stepTitle: group.stepTitle, fieldId: child.id, fieldLabel: child.label, fieldType: numeric ? 'number' : child.fieldType, options: child.options }
            : undefined
        }
        isBooleanCheckbox={false}
        onChange={(value) => onUpdate({ ...condition, value: toValue(value) })}
      />
    </>
  );
}
