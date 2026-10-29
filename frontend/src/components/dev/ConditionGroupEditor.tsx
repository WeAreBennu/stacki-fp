// Recursive AND/OR rule group editor for conditional logic

import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { ConditionGroup, FieldCondition, LogicOperator } from '@/lib/forms/types';
import { isConditionGroup } from '@/lib/forms/conditionalLogic';
import { isCheckboxGroup } from '@/lib/forms/fieldUtils';
import { fieldPath, firstValidOperator, defaultValueForField, type AvailableField } from './conditionalLogicShared';
import { ConditionRow } from './ConditionRow';
import { ConditionQuickAdd } from './ConditionQuickAdd';

interface ConditionGroupEditorProps {
  group: ConditionGroup;
  availableFields: AvailableField[];
  onChange: (group: ConditionGroup) => void;
  onDeleteGroup?: () => void;
  depth?: number;
}

export function ConditionGroupEditor({
  group,
  availableFields,
  onChange,
  onDeleteGroup,
  depth = 0,
}: ConditionGroupEditorProps) {
  const updateRule = (index: number, rule: FieldCondition | ConditionGroup) => {
    onChange({ ...group, rules: group.rules.map((r, i) => (i === index ? rule : r)) });
  };

  const deleteRule = (index: number) => {
    onChange({ ...group, rules: group.rules.filter((_, i) => i !== index) });
  };

  const setLogic = (logic: LogicOperator) => onChange({ ...group, logic });

  const addRule = (field: AvailableField, operator?: FieldCondition['operator'], value?: any) => {
    const hasOptions = isCheckboxGroup({ type: field.fieldType, options: field.options });
    // getAvailableFields only lists fields with at least one valid operator,
    // so this is never undefined for a field that reached this call.
    const resolvedOperator = operator ?? firstValidOperator(field.fieldType, hasOptions)!;
    const resolvedValue = value ?? defaultValueForField({ fieldType: field.fieldType, hasOptions });
    onChange({ ...group, rules: [...group.rules, { field: fieldPath(field), operator: resolvedOperator, value: resolvedValue }] });
  };

  return (
    <div className={cn('space-y-3', depth > 0 && 'border-l-2 border-border-strong pl-4')}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1 text-xs">
          <span className="text-muted-foreground">Match</span>
          <Button
            type="button"
            size="sm"
            variant={group.logic === 'AND' ? 'default' : 'outline'}
            onClick={() => setLogic('AND')}
            aria-pressed={group.logic === 'AND'}
            className="h-6 px-2 font-mono text-xs"
          >
            AND
          </Button>
          <Button
            type="button"
            size="sm"
            variant={group.logic === 'OR' ? 'default' : 'outline'}
            onClick={() => setLogic('OR')}
            aria-pressed={group.logic === 'OR'}
            className="h-6 px-2 font-mono text-xs"
          >
            OR
          </Button>
        </div>

        {onDeleteGroup && (
          <Button
            size="xs"
            variant="destructive"
            onClick={onDeleteGroup}
          >
            Delete group
          </Button>
        )}
      </div>

      <div className="space-y-2">
        {group.rules.map((rule, index) =>
          isConditionGroup(rule) ? (
            <ConditionGroupEditor
              key={index}
              group={rule}
              availableFields={availableFields}
              onChange={updated => updateRule(index, updated)}
              onDeleteGroup={() => deleteRule(index)}
              depth={depth + 1}
            />
          ) : (
            <ConditionRow
              key={index}
              index={index}
              condition={rule}
              availableFields={availableFields}
              onUpdate={updated => updateRule(index, updated)}
              onDelete={() => deleteRule(index)}
            />
          )
        )}
      </div>

      <div className="flex gap-2">
        <Button
          size="sm"
          variant="outline"
          onClick={() => availableFields[0] && addRule(availableFields[0])}
          className="h-7 text-xs"
        >
          <Plus className="size-4" aria-hidden="true" />
          Add rule
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={() => onChange({ ...group, rules: [...group.rules, { logic: 'AND', rules: [] }] })}
          className="h-7 text-xs"
        >
          <Plus className="size-4" aria-hidden="true" />
          Add group
        </Button>
      </div>

      <ConditionQuickAdd
        availableFields={availableFields}
        onAddField={field => addRule(field)}
        onAddRegex={preset => availableFields[0] && addRule(availableFields[0], 'regex', preset.pattern)}
      />
    </div>
  );
}
