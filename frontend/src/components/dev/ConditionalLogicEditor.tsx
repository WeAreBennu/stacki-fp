// Conditional Logic Editor
// Top-level entry point: normalizes legacy/ConditionGroup shapes and
// renders the recursive AND/OR rule builder

import { Label } from '@/components/ui/label';
import type { ConditionGroup, FormStep, ShowIfCondition } from '@/lib/forms/types';
import { getAvailableFields } from './conditionalLogicShared';
import { ConditionGroupEditor } from './ConditionGroupEditor';

interface ConditionalLogicEditorProps {
  conditions: ShowIfCondition | undefined;
  allSteps: FormStep[];
  currentStepId: string;
  onUpdate: (conditions: ShowIfCondition | undefined) => void;
}

function toGroup(conditions: ShowIfCondition | undefined): ConditionGroup {
  if (!conditions) return { logic: 'AND', rules: [] };
  if (Array.isArray(conditions)) return { logic: 'AND', rules: conditions };
  return conditions;
}

export function ConditionalLogicEditor({
  conditions,
  allSteps,
  currentStepId,
  onUpdate,
}: ConditionalLogicEditorProps) {
  const availableFields = getAvailableFields(allSteps, currentStepId);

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

  const group = toGroup(conditions);

  return (
    <div className="space-y-3">
      <Label className="text-xs font-semibold">Show this field when</Label>

      {group.rules.length === 0 && (
        <div className="text-sm text-gray-600 bg-blue-50 p-3 rounded border border-blue-200">
          Always visible • Click "Add Rule" to add conditions
        </div>
      )}

      <ConditionGroupEditor
        group={group}
        availableFields={availableFields}
        onChange={updated => onUpdate(updated.rules.length === 0 ? undefined : updated)}
      />
    </div>
  );
}
