// Form field utilities
// Helper functions for field and step ID generation

import type { FieldType, FormField, FormStep } from './types';

// A "checkbox" field is either a single boolean checkbox (no options, value
// is true/false) or a checkbox group (options present, value is a list of
// the checked option values). Several places need to tell them apart.
export function isCheckboxGroup(field: { type: FieldType; options?: unknown[] }): boolean {
  return field.type === 'checkbox' && (field.options?.length ?? 0) > 0;
}

export function generateFieldId(label: string): string {
  return label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .replace(/_+/g, '_') || 'field';
}

export function generateUniqueId(prefix: string = 'item'): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

// Field ids only need to be unique within one form (form data is stored per
// form as { step_id: { field_id: value } }), so every form can have its own
// first_name. A clash inside the form gets the next free _2, _3 suffix.
export function uniqueFieldId(base: string, taken: Iterable<string>): string {
  const used = new Set(taken);
  if (!used.has(base)) return base;
  let n = 2;
  while (used.has(`${base}_${n}`)) n++;
  return `${base}_${n}`;
}

export function collectFieldIds(steps: FormStep[]): string[] {
  return steps.flatMap((step) => step.fields.map((field) => field.id));
}

// A field added in the builder: its id follows the label until the id is
// edited by hand or the form is saved.
export function createNewField(steps: FormStep[]): FormField {
  return {
    id: uniqueFieldId(generateFieldId('New Field'), collectFieldIds(steps)),
    idAuto: true,
    type: 'text',
    label: 'New Field',
    validation: {},
  };
}
