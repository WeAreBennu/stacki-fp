// Shared types/constants for the conditional logic rule builder

import type { ComparisonOperator, FieldType, FormStep } from '@/lib/forms/types';

export interface AvailableField {
  stepId: string;
  stepTitle: string;
  fieldId: string;
  fieldLabel: string;
  fieldType: FieldType;
  options?: { value: string; label: string }[];
}

export const OPERATORS: { value: ComparisonOperator; label: string; types: FieldType[] }[] = [
  { value: 'eq', label: 'is equal to', types: ['text', 'number', 'email', 'tel', 'date', 'select', 'radio'] },
  { value: 'neq', label: 'is not equal to', types: ['text', 'number', 'email', 'tel', 'date', 'select', 'radio'] },
  { value: 'gt', label: 'is greater than', types: ['number', 'date'] },
  { value: 'gte', label: 'is greater than or equal to', types: ['number', 'date'] },
  { value: 'lt', label: 'is less than', types: ['number', 'date'] },
  { value: 'lte', label: 'is less than or equal to', types: ['number', 'date'] },
  { value: 'in', label: 'is any of', types: ['text', 'select', 'radio', 'checkbox'] },
  { value: 'contains', label: 'contains', types: ['text', 'textarea', 'checkbox'] },
  { value: 'regex', label: 'matches pattern (regex)', types: ['text', 'textarea', 'email', 'tel'] },
];

// A checkbox field is either a single boolean checkbox (no options, value is
// true/false) or a checkbox group (options present, value is a list of the
// checked option values). The two need different operators.
const BOOLEAN_CHECKBOX_OPERATORS: ComparisonOperator[] = ['eq', 'neq'];
const CHECKBOX_GROUP_OPERATORS: ComparisonOperator[] = ['in', 'contains'];

export function operatorsForType(
  fieldType: FieldType,
  hasOptions = false
): { value: ComparisonOperator; label: string; types: FieldType[] }[] {
  if (fieldType === 'checkbox') {
    const allowed = hasOptions ? CHECKBOX_GROUP_OPERATORS : BOOLEAN_CHECKBOX_OPERATORS;
    return OPERATORS.filter(op => allowed.includes(op.value));
  }
  return OPERATORS.filter(op => op.types.includes(fieldType));
}

export function firstValidOperator(fieldType: FieldType, hasOptions = false): ComparisonOperator | undefined {
  return operatorsForType(fieldType, hasOptions)[0]?.value;
}

export function isOperatorValidForType(
  fieldType: FieldType,
  operator: ComparisonOperator,
  hasOptions = false
): boolean {
  return operatorsForType(fieldType, hasOptions).some(op => op.value === operator);
}

export function fieldPath(field: AvailableField): string {
  return `${field.stepId}.${field.fieldId}`;
}

export function getAvailableFields(allSteps: FormStep[], currentStepId: string): AvailableField[] {
  const availableFields: AvailableField[] = [];

  for (const step of allSteps) {
    if (step.id === currentStepId) break;

    for (const field of step.fields) {
      availableFields.push({
        stepId: step.id,
        stepTitle: step.title,
        fieldId: field.id,
        fieldLabel: field.label,
        fieldType: field.type,
        options: field.options,
      });
    }
  }

  return availableFields;
}
