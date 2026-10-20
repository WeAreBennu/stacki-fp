// Focus management for a repeatable group. After Add another, focus goes to
// the first control of the new row; after Remove, to the row that took the
// removed row's place (or the new last row). A row with nothing to focus
// sends focus to the group's Add another button.

import { useEffect, useRef } from 'react';

const FOCUSABLE = 'input:not([type="hidden"]), select, textarea, button, [tabindex]:not([tabindex="-1"])';

export const rowId = (groupId: string, index: number) => `${groupId}-row-${index}`;
export const addButtonId = (groupId: string) => `${groupId}-add`;

export function useRowFocus(groupId: string) {
  const pending = useRef<number | null>(null);

  useEffect(() => {
    if (pending.current === null) return;
    const row = document.getElementById(rowId(groupId, pending.current));
    pending.current = null;
    const target = row?.querySelector<HTMLElement>(FOCUSABLE) ?? document.getElementById(addButtonId(groupId));
    target?.focus();
  });

  return (index: number) => {
    pending.current = Math.max(0, index);
  };
}
