// Generic (non-flow) submissions store form_data as step -> field -> value,
// with no schema needed to print it (SubmissionFormData.tsx renders the
// admin view the same way). Each step becomes a section; group-row toggle
// fields and empty values are skipped, same as the admin view.
import { TOGGLES_SUFFIX } from '@/lib/forms/groupToggles';
import { humanize } from './humanize';
import type { PdfSection } from './types';

const hasValue = (value: unknown) => value !== undefined && value !== null && value !== '';

function describeGroupRow(row: Record<string, unknown>): string {
  return Object.entries(row)
    .filter(([key]) => !key.endsWith(TOGGLES_SUFFIX) && hasValue(row[key]))
    .map(([key, value]) => `${humanize(key)}: ${value}`)
    .join(', ');
}

function isRowArray(value: unknown): value is Record<string, unknown>[] {
  return Array.isArray(value) && value.every((row) => row && typeof row === 'object' && !Array.isArray(row));
}

function stepFields(stepData: Record<string, unknown>): PdfSection['fields'] {
  return Object.entries(stepData)
    .filter(([fieldId, value]) => !fieldId.endsWith(TOGGLES_SUFFIX) && hasValue(value))
    .map(([fieldId, value]) => ({
      label: humanize(fieldId),
      value: isRowArray(value) ? value.map(describeGroupRow).join('; ') : value,
    }));
}

export function buildGenericSections(formData: Record<string, unknown>): PdfSection[] {
  return Object.entries(formData).flatMap(([stepId, stepData]) => {
    if (stepData && typeof stepData === 'object' && !Array.isArray(stepData)) {
      const fields = stepFields(stepData as Record<string, unknown>);
      return fields.length > 0 ? [{ title: humanize(stepId), fields }] : [];
    }
    return hasValue(stepData) ? [{ title: humanize(stepId), fields: [{ label: humanize(stepId), value: stepData }] }] : [];
  });
}
