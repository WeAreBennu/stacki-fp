// Formats active build sheet field values for the client review screen.
import { isRowEmpty } from '@/lib/forms/groupValidation';
import { formatPin1Orientation, isPin1Selection } from '@/lib/forms/pin1Orientation';
import type { FormField, UploadedFileRef } from '@/lib/forms/types';
import { isUnitValue, numberOf } from '@/lib/forms/unitValues';
import { isUnsure, UNSURE_LABEL } from '@/lib/forms/unsure';

export type ReviewValue =
  | { kind: 'empty' }
  | { kind: 'text'; text: string }
  | { kind: 'files'; files: UploadedFileRef[] }
  | { kind: 'group'; rows: Array<Record<string, unknown>> };

const EMPTY: ReviewValue = { kind: 'empty' };

export function normalizeFiles(value: unknown): UploadedFileRef[] {
  const list = Array.isArray(value) ? value : value ? [value] : [];
  return list.filter(
    (item): item is UploadedFileRef =>
      item !== null &&
      typeof item === 'object' &&
      typeof (item as UploadedFileRef).path === 'string' &&
      typeof (item as UploadedFileRef).name === 'string' &&
      typeof (item as UploadedFileRef).size === 'number',
  );
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function optionText(options: NonNullable<FormField['options']>, value: unknown): ReviewValue {
  const labels = new Map(options.map((opt) => [opt.value, opt.label]));
  if (Array.isArray(value)) {
    const mapped = value.map((item) => labels.get(String(item)) ?? String(item));
    return mapped.length > 0 ? { kind: 'text', text: mapped.join(', ') } : EMPTY;
  }
  return { kind: 'text', text: labels.get(String(value)) ?? String(value) };
}

export function formatFieldValue(
  field: FormField,
  stepValues: Record<string, unknown> | undefined,
): ReviewValue {
  if (isUnsure(field, stepValues)) return { kind: 'text', text: UNSURE_LABEL };
  const raw = stepValues?.[field.id];
  if (raw === undefined || raw === null || raw === '') return EMPTY;

  if (field.type === 'file') {
    const files = normalizeFiles(raw);
    return files.length > 0 ? { kind: 'files', files } : EMPTY;
  }
  if (field.type === 'group') {
    const rows = (Array.isArray(raw) ? raw : [])
      .filter((row): row is Record<string, unknown> => row !== null && typeof row === 'object')
      .filter((row) => !isRowEmpty(row));
    return rows.length > 0 ? { kind: 'group', rows } : EMPTY;
  }
  if (isUnitValue(raw)) {
    if (numberOf(raw.value) === null) return EMPTY;
    const unitLabel = field.units?.find((u) => u.value === raw.unit)?.label ?? raw.unit;
    return { kind: 'text', text: `${raw.value} ${unitLabel}` };
  }
  if (isPin1Selection(raw)) return { kind: 'text', text: formatPin1Orientation(raw) };
  if (field.type === 'checkbox' && !field.options) {
    return { kind: 'text', text: raw === true ? 'Yes' : 'No' };
  }
  if (field.options) return optionText(field.options, raw);
  return { kind: 'text', text: String(raw) };
}
