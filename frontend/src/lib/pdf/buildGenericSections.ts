// Generic (non-flow) submissions store form_data as step -> field -> value,
// with no schema needed to print it (SubmissionFormData.tsx renders the
// admin view the same way). A nested step object becomes its own section;
// flat top-level fields (no step grouping) are collected into one shared
// "Submission details" section instead of one section per field - a
// one-field section repeats its field name as both heading and label,
// and a heavy rule per field reads as noise rather than structure.
// Group-row toggle fields and empty values are skipped, same as the admin
// view. Field values are passed through as-is - stringifyFieldValue
// (fieldValue.ts) formats units, files and repeatable groups at render time.
import { TOGGLES_SUFFIX } from '@/lib/forms/groupToggles';
import { humanize } from './humanize';
import type { PdfSection } from './types';

const hasValue = (value: unknown) => value !== undefined && value !== null && value !== '';

function stepFields(stepData: Record<string, unknown>): PdfSection['fields'] {
  return Object.entries(stepData)
    .filter(([fieldId, value]) => !fieldId.endsWith(TOGGLES_SUFFIX) && hasValue(value))
    .map(([fieldId, value]) => ({ label: humanize(fieldId), value }));
}

export function buildGenericSections(formData: Record<string, unknown>): PdfSection[] {
  const sections: PdfSection[] = [];
  const flatFields: PdfSection['fields'] = [];

  for (const [key, value] of Object.entries(formData)) {
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      const fields = stepFields(value as Record<string, unknown>);
      if (fields.length > 0) sections.push({ title: humanize(key), fields });
    } else if (hasValue(value)) {
      flatFields.push({ label: humanize(key), value });
    }
  }

  return flatFields.length > 0 ? [{ title: 'Submission details', fields: flatFields }, ...sections] : sections;
}
