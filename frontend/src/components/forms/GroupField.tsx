// Repeatable group field: rows of child fields with Add another / Remove row,
// group-level toggles (shared or waived children), row validation errors and
// a polite live region for add and remove announcements. Toggle state is
// recorded in the step data (see groupToggles.ts), not kept locally.

import { useState } from 'react';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { FieldError } from './FieldError';
import { fieldHelp, fieldLabel, fieldsetClass } from './fieldStyles';
import { FieldRenderer } from './FieldRenderer';
import { GroupRow } from './GroupRow';
import { addButtonId, useRowFocus } from './useRowFocus';
import { GroupToggles } from './GroupToggles';
import type { EvaluationContext, FormField, RowToggle } from '@/lib/forms/types';
import { groupLimits } from '@/lib/forms/groupValidation';
import { activeChildIds, type ToggleState } from '@/lib/forms/groupToggles';
import { normalizeRows, setChildInAllRows, sharedValue, type Row } from '@/lib/forms/groupRows';

interface GroupFieldProps {
  field: FormField;
  value: unknown;
  onChange: (value: Row[]) => void;
  // The recorded toggle state, and how to record a change to it.
  toggleState?: ToggleState;
  onToggleStateChange?: (state: ToggleState) => void;
  error?: string;
  // Row errors keyed "[<row index>].<child id>" and "[shared].<child id>".
  rowErrors?: Record<string, string>;
  context: EvaluationContext;
  uploadsDisabled?: boolean;
  uploadsDisabledReason?: string;
}

export function GroupField({
  field,
  value,
  onChange,
  toggleState = {},
  onToggleStateChange,
  error,
  rowErrors,
  context,
  uploadsDisabled,
  uploadsDisabledReason,
}: GroupFieldProps) {
  const rows = normalizeRows(field, value);
  const { max, min } = groupLimits(field);
  const { waived, shared: sharedIds } = activeChildIds(field, toggleState);
  const hidden = new Set([...sharedIds, ...waived]);
  const [announcement, setAnnouncement] = useState('');
  const focusRow = useRowFocus(field.id);
  const errorId = `${field.id}-error`;

  const sharedChildren = (field.children ?? []).filter((child) => sharedIds.has(child.id));

  const addRow = () => {
    const fresh: Row = {};
    for (const childId of sharedIds) fresh[childId] = sharedValue(rows, childId);
    const next = [...rows, fresh];
    focusRow(next.length - 1);
    setAnnouncement(`Row ${next.length} added`);
    onChange(next);
  };

  const removeRow = (index: number) => {
    setAnnouncement(`Row ${index + 1} removed`);
    focusRow(Math.min(index, rows.length - 2));
    onChange(rows.filter((_, i) => i !== index));
  };

  const changeChild = (index: number, childId: string, next: unknown) =>
    onChange(rows.map((row, i) => (i === index ? { ...row, [childId]: next } : row)));

  // Checking "same for all" gives every row the first value already entered.
  const changeToggle = (toggle: RowToggle, on: boolean) => {
    if (on && toggle.mode === 'shared') {
      onChange(setChildInAllRows(rows, toggle.childId, sharedValue(rows, toggle.childId)));
    }
    onToggleStateChange?.({ ...toggleState, [toggle.id]: on });
  };

  return (
    <fieldset className={fieldsetClass} aria-describedby={error ? errorId : undefined}>
      <legend className={cn('mb-0 p-0', fieldLabel)}>{field.label}</legend>
      {field.helpText && <p className={fieldHelp}>{field.helpText}</p>}
      <GroupToggles groupId={field.id} toggles={field.rowToggles ?? []} checked={toggleState} onToggle={changeToggle} />
      {sharedChildren.map((child) => (
        <FieldRenderer
          key={child.id}
          field={{ ...child, id: `${field.id}-shared-${child.id}` }}
          value={sharedValue(rows, child.id)}
          onChange={(next) => onChange(setChildInAllRows(rows, child.id, next))}
          error={rowErrors?.[`[shared].${child.id}`]}
          context={context}
          uploadsDisabled={uploadsDisabled}
          uploadsDisabledReason={uploadsDisabledReason}
        />
      ))}
      {rows.map((row, index) => (
        <GroupRow
          key={index}
          field={field}
          index={index}
          count={rows.length}
          row={row}
          hidden={hidden}
          canRemove={rows.length > min}
          rowErrors={rowErrors}
          context={context}
          onChildChange={changeChild}
          onRemove={removeRow}
          uploadsDisabled={uploadsDisabled}
          uploadsDisabledReason={uploadsDisabledReason}
        />
      ))}
      <Button
        id={addButtonId(field.id)}
        type="button"
        variant="outline"
        className="self-start"
        disabled={rows.length >= max}
        onClick={addRow}
      >
        <Plus className="size-4" aria-hidden="true" />
        Add another
      </Button>
      {error && (
        <FieldError id={errorId}>
          {error}
        </FieldError>
      )}
      <p role="status" aria-live="polite" className="sr-only">
        {announcement}
      </p>
    </fieldset>
  );
}
