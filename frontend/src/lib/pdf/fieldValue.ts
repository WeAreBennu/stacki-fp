// Turns any stored field value into the plain text a field row prints.
// Build-sheet fields store more than primitives: a unit field is
// { value, unit }, a file field is a storage ref { path, name, size }, and
// a repeatable group is an array of row objects - all would otherwise
// print as "[object Object]".
import { TOGGLES_SUFFIX } from '@/lib/forms/groupToggles';
import { formatPin1Orientation, isPin1OrientationValue } from '@/lib/forms/pin1Orientation';
import { humanize } from './humanize';

const hasValue = (value: unknown) => value !== undefined && value !== null && value !== '';

// Symbols the unit catalog's codes (src/lib/forms/unitCatalog.ts) print as.
const UNIT_SYMBOLS: Record<string, string> = {
  nm: 'nm', um: 'µm', mil: 'mil', mm: 'mm', cm: 'cm', in: 'in', m: 'm',
  mg: 'mg', g: 'g', kg: 'kg', ms: 'ms', s: 's', min: 'min', h: 'h',
};

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isUnitValue(value: unknown): value is { value: unknown; unit: string } {
  return isPlainObject(value) && 'value' in value && typeof value.unit === 'string';
}

function isFileRef(value: unknown): value is { path: string; name: string } {
  return isPlainObject(value) && typeof value.path === 'string' && typeof value.name === 'string';
}

function isRowArray(value: unknown): value is Record<string, unknown>[] {
  return (
    Array.isArray(value) &&
    value.length > 0 &&
    value.every((item) => isPlainObject(item) && !isUnitValue(item) && !isFileRef(item))
  );
}

function describeRow(row: Record<string, unknown>): string {
  return Object.entries(row)
    .filter(([key, value]) => !key.endsWith(TOGGLES_SUFFIX) && hasValue(value))
    .map(([key, value]) => `${humanize(key)}: ${stringifyFieldValue(value)}`)
    .join(', ');
}

function describeRows(rows: Record<string, unknown>[]): string {
  const described = rows.map(describeRow).filter((row) => row !== '');
  if (described.length === 0) return '(none)';
  return described.map((row, i) => `Row ${i + 1}: ${row}`).join('; ');
}

export function stringifyFieldValue(value: unknown): string {
  if (isUnitValue(value)) {
    return `${value.value} ${UNIT_SYMBOLS[value.unit] ?? value.unit}`;
  }
  if (isPin1OrientationValue(value)) {
    return formatPin1Orientation(value);
  }
  if (isFileRef(value)) {
    return value.name;
  }
  if (isRowArray(value)) {
    return describeRows(value);
  }
  if (Array.isArray(value)) return value.map(stringifyFieldValue).join(', ');
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (isPlainObject(value)) return JSON.stringify(value);
  return String(value);
}
