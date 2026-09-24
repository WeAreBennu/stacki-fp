// Form schemas used as fixtures. formData is keyed [stepId][fieldId].

import type { FormField, FormStep } from '../../../../src/lib/forms/types';

const opts = (...pairs: [string, string][]) => pairs.map(([value, label]) => ({ value, label }));

export const SERVICES: FormField = {
  id: 'services', type: 'checkbox', label: 'Services Required', validation: { required: true },
  options: opts(['back_grinding', 'Back grinding'], ['dicing', 'Dicing'], ['assembly', 'Assembly']),
};

// Form A: every field type the checklist names, plus conditional fields in
// step 2 that depend on step 1 (showIf may only reference earlier steps).
export const FORM_A_STEPS: FormStep[] = [
  {
    id: 'details', title: 'Details', fields: [
      { id: 'customer_name', type: 'text', label: 'Customer name', validation: { required: true } },
      { id: 'quantity', type: 'number', label: 'Quantity', validation: { min: 1, max: 1000 } },
      {
        id: 'thickness', type: 'unit', label: 'Die thickness', units: [
          { label: 'Millimeters', value: 'mm', conversionFactor: 1000 },
          { label: 'Microns', value: 'um', conversionFactor: 1 },
          { label: 'Mils', value: 'mil', conversionFactor: 25.4 },
        ],
      },
      { id: 'package', type: 'select', label: 'Package', options: opts(['qfn', 'QFN'], ['bga', 'BGA']) },
      { id: 'priority', type: 'radio', label: 'Priority', options: opts(['standard', 'Standard'], ['rush', 'Rush']) },
      SERVICES,
      { id: 'drawing', type: 'file', label: 'Drawing', accept: '.pdf' },
    ],
  },
  {
    id: 'extras', title: 'Extras', fields: [
      {
        id: 'dicing_notes', type: 'text', label: 'Dicing notes',
        showIf: { logic: 'AND', rules: [{ field: 'details.services', operator: 'contains', value: 'dicing' }] },
      },
      {
        id: 'rush_reason', type: 'text', label: 'Rush reason',
        showIf: { logic: 'AND', rules: [{ field: 'details.priority', operator: 'eq', value: 'rush' }] },
      },
      { id: 'general_notes', type: 'textarea', label: 'General notes' },
    ],
  },
];

// Form A with its conditional step-2 fields required, for the checklist
// item "hidden required field doesn't block submit".
export const FORM_A_STRICT_STEPS: FormStep[] = FORM_A_STEPS.map(step => ({
  ...step,
  fields: step.fields.map(f => (f.showIf ? { ...f, validation: { required: true } } : f)),
}));

// A single step, so the required checkbox group is validated on Submit.
export const SINGLE_STEP: FormStep[] = [
  {
    id: 'main', title: 'Main', fields: [
      { id: 'reference', type: 'text', label: 'Reference' },
      SERVICES,
      { id: 'priority', type: 'radio', label: 'Priority', options: opts(['standard', 'Standard'], ['rush', 'Rush']) },
    ],
  },
];

export const TINY: FormStep[] = [
  { id: 'main', title: 'Main', fields: [{ id: 'note', type: 'text', label: 'Note' }] },
];

// Minimal valid submission data for Form A (no conditional fields shown).
export function formAData(marker: string) {
  return {
    details: { customer_name: marker, services: ['back_grinding'], priority: 'standard' },
    extras: { general_notes: `notes for ${marker}` },
  };
}
