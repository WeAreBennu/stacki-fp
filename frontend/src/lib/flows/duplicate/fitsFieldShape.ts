// Whether a copied answer still has the shape its field stores. A field can
// keep its id and change type between module revisions (a Yes / No question
// that became checkboxes, a text box that became the Pin 1 selector). The old
// answer would then be hidden in the form but still sent.
import { isPin1Selection } from '@/lib/forms/pin1Orientation';
import type { FormField } from '@/lib/forms/types';

const isBlank = (value: unknown) => value === undefined || value === null || value === '';

export function fitsFieldShape(field: FormField, value: unknown): boolean {
  if (isBlank(value)) return true;
  if (field.type === 'pin1_orientation') return isPin1Selection(value);
  if (!field.options?.length) return true;
  return Array.isArray(value) === (field.type === 'checkbox');
}
