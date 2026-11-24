// One row of a repeatable group: a fieldset whose legend gives its position,
// the row's child fields, and its own Remove button.

import { Button } from '@/components/ui/button';
import type { EvaluationContext, FormField } from '@/lib/forms/types';
import { evaluateConditions } from '@/lib/forms/conditionalLogic';
import { rowContext, type Row } from '@/lib/forms/groupRows';
import { FieldRenderer } from './FieldRenderer';
import { rowId } from './useRowFocus';

export const rowFieldId = (groupId: string, index: number, childId: string) => `${groupId}-r${index}-${childId}`;

interface GroupRowProps {
  field: FormField;
  index: number;
  count: number;
  row: Row;
  hidden: Set<string>;
  canRemove: boolean;
  rowErrors?: Record<string, string>;
  context: EvaluationContext;
  onChildChange: (index: number, childId: string, value: unknown) => void;
  onRemove: (index: number) => void;
  uploadsDisabled?: boolean;
  uploadsDisabledReason?: string;
}

export function GroupRow({
  field,
  index,
  count,
  row,
  hidden,
  canRemove,
  rowErrors,
  context,
  onChildChange,
  onRemove,
  uploadsDisabled,
  uploadsDisabledReason,
}: GroupRowProps) {
  const ctx = rowContext(context, row);
  const visible = (field.children ?? []).filter(
    (child) => !hidden.has(child.id) && evaluateConditions(child.showIf, ctx)
  );

  return (
    <fieldset
      className="m-0 flex min-w-0 flex-col gap-3 rounded-lg border border-border bg-card px-4 pt-3 pb-4"
      id={rowId(field.id, index)}
    >
      <legend className="px-1 text-xs font-semibold tracking-[0.08em] text-muted-foreground uppercase">
        {`${field.label} ${index + 1} of ${count}`}
      </legend>
      {visible.map((child) => (
        <FieldRenderer
          key={child.id}
          field={{ ...child, id: rowFieldId(field.id, index, child.id) }}
          value={row[child.id]}
          onChange={(value) => onChildChange(index, child.id, value)}
          error={rowErrors?.[`[${index}].${child.id}`]}
          context={ctx}
          uploadsDisabled={uploadsDisabled}
          uploadsDisabledReason={uploadsDisabledReason}
        />
      ))}
      {canRemove && (
        <Button type="button" variant="outline" size="sm" className="self-start" onClick={() => onRemove(index)}>
          {`Remove row ${index + 1}`}
        </Button>
      )}
    </fieldset>
  );
}
