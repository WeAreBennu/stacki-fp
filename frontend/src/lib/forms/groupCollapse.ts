// Applies a group's checked toggles to its posted rows before they are
// validated and stored. A waived child is dropped from every row. A shared
// ("same for all") child holds one value, written to every stored row. A row
// whose only values are shared or waived has nothing of its own, so it is
// empty: it is not stored and does not count toward minRows.

import type { FormField } from './types';
import { firstValue, isEmptyValue, isRowEmpty } from './rowEmpty';

type Row = Record<string, any>;

const isPlainObject = (value: unknown): value is Row =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

const omitKeys = (row: Row, keys: Set<string>) => Object.fromEntries(Object.entries(row).filter(([k]) => !keys.has(k)));

export function collapseRows(
  field: FormField,
  value: unknown,
  waived: Set<string>,
  shared: Set<string>
): { rows: Row[]; sharedValues: Map<string, unknown> } {
  const posted = (Array.isArray(value) ? value : []).filter(isPlainObject);
  const sharedValues = new Map([...shared].map((id) => [id, firstValue(posted, id)] as const));
  const collapsed = new Set([...waived, ...shared]);
  // When every child is collapsed, a row is judged on all its values.
  const allCollapsed = (field.children ?? []).every((child) => collapsed.has(child.id));
  const ignored = allCollapsed ? waived : collapsed;

  const rows = posted
    .filter((row) => !isRowEmpty(omitKeys(row, ignored)))
    .map((row) => {
      const next = omitKeys(row, collapsed);
      for (const [id, shareValue] of sharedValues) {
        if (!isEmptyValue(shareValue)) next[id] = shareValue;
      }
      return next;
    });
  return { rows, sharedValues };
}
