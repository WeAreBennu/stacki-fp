// Shared value rendering for the admin submission views. Objects render as
// JSON and repeatable group rows are recognised by shape.

// A group value is an array of row objects. Uploaded file refs are also
// arrays of objects, but they always carry a stored path, so they are excluded.
export const isGroupRows = (value: unknown): value is Array<Record<string, unknown>> =>
  Array.isArray(value) &&
  value.length > 0 &&
  value.every((item) => item !== null && typeof item === 'object' && !Array.isArray(item) && !('path' in item));

export function Value({ value }: { value: unknown }) {
  if (typeof value === 'object' && value !== null) {
    return (
      <pre className="text-sm bg-white p-2 rounded border whitespace-pre-wrap break-all">{JSON.stringify(value, null, 2)}</pre>
    );
  }
  return <p className="text-sm">{String(value)}</p>;
}
