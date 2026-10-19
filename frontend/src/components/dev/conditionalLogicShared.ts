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

export function firstValidOperator(fieldType: FieldType): ComparisonOperator | undefined {
  return OPERATORS.find(op => op.types.includes(fieldType))?.value;
}

export function isOperatorValidForType(fieldType: FieldType, operator: ComparisonOperator): boolean {
  return OPERATORS.some(op => op.value === operator && op.types.includes(fieldType));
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
