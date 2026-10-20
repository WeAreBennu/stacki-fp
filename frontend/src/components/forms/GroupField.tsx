// Repeatable group field: rows of child fields with Add another / Remove row,
// group-level toggles (shared or waived children), row validation errors and
// a polite live region for add and remove announcements.

import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { FieldRenderer } from './FieldRenderer';
import { GroupRow, rowFieldId } from './GroupRow';
import { GroupToggles } from './GroupToggles';
import type { EvaluationContext, FormField, RowToggle } from '@/lib/forms/types';
import { groupLimits } from '@/lib/forms/groupValidation';
import {
  isSharedFromRows,
  normalizeRows,
  setChildInAllRows,
  sharedValue,
  togglesFor,
  withoutChild,
  type Row,
} from '@/lib/forms/groupRows';

interface GroupFieldProps {
  field: FormField;
  value: unknown;
  onChange: (value: Row[]) => void;
  error?: string;
  // Row errors keyed "[<row index>].<child id>".
  rowErrors?: Record<string, string>;
  context: EvaluationContext;
}

export function GroupField({ field, value, onChange, error, rowErrors, context }: GroupFieldProps) {
  const rows = normalizeRows(field, value);
  const { max } = groupLimits(field);
  const toggles = field.rowToggles ?? [];
  const [checked, setChecked] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(
      togglesFor(field, 'shared').map((t) => [t.id, isSharedFromRows(rows, t.childId)])
    )
  );
  const [announcement, setAnnouncement] = useState('');
  const pendingFocus = useRef<number | null>(null);

  const sharedIds = new Set(togglesFor(field, 'shared').filter((t) => checked[t.id]).map((t) => t.childId));
  const waivedIds = new Set(togglesFor(field, 'waive').filter((t) => checked[t.id]).map((t) => t.childId));
  const hidden = new Set([...sharedIds, ...waivedIds]);
  const sharedChildren = (field.children ?? []).filter((child) => sharedIds.has(child.id));
  const firstFocusable = (field.children ?? []).find((child) => !hidden.has(child.id))?.id;

  // After Add, focus the first input of the new row.
  useEffect(() => {
    if (pendingFocus.current === null || !firstFocusable) return;
    const target = document.getElementById(rowFieldId(field.id, pendingFocus.current, firstFocusable));
    pendingFocus.current = null;
    target?.focus();
  });

  const addRow = () => {
    if (rows.length >= max) return;
    const fresh: Row = {};
    for (const childId of sharedIds) fresh[childId] = sharedValue(rows, childId);
    const next = [...rows, fresh];
    pendingFocus.current = next.length - 1;
    setAnnouncement(`Row ${next.length} added`);
    onChange(next);
  };

  const removeRow = (index: number) => {
    setAnnouncement(`Row ${index + 1} removed`);
    onChange(rows.filter((_, i) => i !== index));
  };

  const changeChild = (index: number, childId: string, next: unknown) =>
    onChange(rows.map((row, i) => (i === index ? { ...row, [childId]: next } : row)));

  const changeToggle = (toggle: RowToggle, on: boolean) => {
    setChecked((prev) => ({ ...prev, [toggle.id]: on }));
    if (toggle.mode === 'waive') onChange(on ? withoutChild(rows, toggle.childId) : rows);
  };

  return (
    <fieldset className="space-y-3">
      <legend className="text-sm leading-none font-medium">{field.label}</legend>
      {field.helpText && <p className="text-sm text-gray-500">{field.helpText}</p>}
      <GroupToggles
        groupId={field.id}
        toggles={toggles}
        checked={checked}
        onToggle={changeToggle}
      />
      {sharedChildren.map((child) => (
        <FieldRenderer
          key={child.id}
          field={{ ...child, id: `${field.id}-shared-${child.id}` }}
          value={sharedValue(rows, child.id)}
          onChange={(next) => onChange(setChildInAllRows(rows, child.id, next))}
          context={context}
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
          canRemove={rows.length > groupLimits(field).min}
          rowErrors={rowErrors}
          context={context}
          onChildChange={changeChild}
          onRemove={removeRow}
        />
      ))}
      <Button type="button" variant="outline" disabled={rows.length >= max} onClick={addRow}>
        Add another
      </Button>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <p role="status" aria-live="polite" className="sr-only">
        {announcement}
      </p>
    </fieldset>
  );
}
