// "I'm not sure" answers (#122). A field with allowUnsure stores the choice
// beside its value, under "<field id>__unsure", like a group's toggle state.
// An unsure field is not checked: it goes to QP instead of blocking submit.
import type { FormField } from './types';

export const UNSURE_SUFFIX = '__unsure';
export const UNSURE_LABEL = 'Not sure, QP to help';

export const unsureKeyOf = (fieldId: string): string => `${fieldId}${UNSURE_SUFFIX}`;

export function isUnsure(field: Pick<FormField, 'id' | 'allowUnsure'>, stepData: Record<string, unknown> | undefined): boolean {
  return !!field.allowUnsure && stepData?.[unsureKeyOf(field.id)] === true;
}

export const unsureMessage = (label: string): string => `${label}: the client is not sure and asks QP for help.`;
