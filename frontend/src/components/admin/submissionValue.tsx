// Shared value rendering for the admin submission views. A Pin 1 value reads as
// a sentence, other objects render as JSON, and repeatable group rows are recognised by shape.

import { formatPin1Orientation, isPin1Selection } from '@/lib/forms/pin1Orientation';

// A group value is an array of row objects. Uploaded file refs are also
// arrays of objects, but they always carry a stored path, so they are excluded.
export const isGroupRows = (value: unknown): value is Array<Record<string, unknown>> =>
  Array.isArray(value) &&
  value.length > 0 &&
  value.every((item) => item !== null && typeof item === 'object' && !Array.isArray(item) && !('path' in item));

const isPrimitiveList = (value: unknown): value is Array<string | number | boolean> =>
  Array.isArray(value) && value.every((item) => ['string', 'number', 'boolean'].includes(typeof item));

export function Value({ value }: { value: unknown }) {
  // Checkbox answers and other plain lists read as a line, not as JSON.
  if (isPrimitiveList(value)) {
    return <p className="text-sm">{value.length ? value.map(String).join(', ') : '-'}</p>;
  }
  if (isPin1Selection(value)) return <p className="text-sm">{formatPin1Orientation(value)}</p>;
  if (typeof value === 'object' && value !== null) {
    return (
      <pre className="rounded-sm border border-border bg-background p-2 font-mono text-xs whitespace-pre-wrap break-all">{JSON.stringify(value, null, 2)}</pre>
    );
  }
  return <p className="text-sm">{String(value)}</p>;
}
