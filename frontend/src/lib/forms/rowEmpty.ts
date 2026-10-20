// A group row is empty when every child is empty. Kept apart from the group
// validation module so the condition evaluator can use it without a cycle.

export const isEmptyValue = (value: unknown) => value === undefined || value === null || value === '';

export function isRowEmpty(row: unknown): boolean {
  if (!row || typeof row !== 'object') return true;
  return Object.values(row as Record<string, unknown>).every(isEmptyValue);
}
