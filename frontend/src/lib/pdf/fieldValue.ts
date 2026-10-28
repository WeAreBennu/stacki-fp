// Turns a stored field value (string, number, boolean, or a multi-select
// array) into the plain text a field row prints.
export function stringifyFieldValue(value: unknown): string {
  if (Array.isArray(value)) return value.map(stringifyFieldValue).join(', ');
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  return String(value);
}
