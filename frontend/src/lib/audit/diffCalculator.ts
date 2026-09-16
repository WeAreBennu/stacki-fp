// Diff calculator utility
// Part of Issue #16 - Create Audit Log Viewer
// Client-safe utility (no server dependencies)

import type { AuditDiff } from './types';

export function calculateDiff(
  oldData: Record<string, any> | null,
  newData: Record<string, any> | null
): AuditDiff[] {
  if (!oldData && !newData) return [];
  if (!oldData) {
    // INSERT - all fields are new
    return Object.keys(newData || {}).map(field => ({
      field,
      old_value: null,
      new_value: newData![field],
      changed: true,
    }));
  }
  if (!newData) {
    // DELETE - all fields are removed
    return Object.keys(oldData).map(field => ({
      field,
      old_value: oldData[field],
      new_value: null,
      changed: true,
    }));
  }

  // UPDATE - compare fields
  const allFields = new Set([
    ...Object.keys(oldData),
    ...Object.keys(newData),
  ]);

  return Array.from(allFields).map(field => {
    const oldValue = oldData[field];
    const newValue = newData[field];
    const changed = JSON.stringify(oldValue) !== JSON.stringify(newValue);

    return {
      field,
      old_value: oldValue,
      new_value: newValue,
      changed,
    };
  }).filter(diff => diff.changed); // Only return changed fields
}
