// Conditional Logic Editor
// Top-level entry point: normalizes legacy/ConditionGroup shapes and
// renders the recursive AND/OR rule builder

import { Label } from '@/components/ui/label';
import { eyebrow } from '@/components/ui/traveler';
import type { ConditionGroup, FormStep, ShowIfCondition } from '@/lib/forms/types';
import { getAvailableFields } from './conditionalLogicShared';
import { ConditionGroupEditor } from './ConditionGroupEditor';

interface ConditionalLogicEditorProps {
  conditions: ShowIfCondition | undefined;
  allSteps: FormStep[];
  currentStepId: string;
  onUpdate: (conditions: ShowIfCondition | undefined) => void;
  // What the conditions control, e.g. "Offer this option if" (#117).
  heading?: string;
  emptyText?: string;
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
  heading = 'Show this field if',
  emptyText = 'Always visible. Add a rule to show this only when another answer matches.',
}: ConditionalLogicEditorProps) {
  const availableFields = getAvailableFields(allSteps, currentStepId);

  if (availableFields.length === 0) {
    return (
      <div className="space-y-2">
        <Label className={eyebrow}>Conditional logic</Label>
        <div className="rounded-lg border border-dashed border-input p-3 text-sm text-muted-foreground">
          Add fields to previous steps to create conditional logic.
        </div>
      </div>
    );
  }

  const group = toGroup(conditions);

  return (
    <div className="space-y-3">
      <Label className={eyebrow}>{heading}</Label>

      {group.rules.length === 0 && (
        <div className="rounded-md border border-border bg-muted p-3 text-sm text-muted-foreground">
          {emptyText}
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
