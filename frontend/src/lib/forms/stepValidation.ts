// Per-step field validation
// Validates the values entered for one form step against each field's rules

import type { FormField, ValidationResult } from './types';
import { convertBetweenUnits } from './unitConversions';

export function validateStepFields(
  fields: FormField[],
  stepData: Record<string, any>
): ValidationResult {
  const errors: Record<string, string> = {};

  for (const field of fields) {
    const value = stepData?.[field.id];

    const isEmpty = Array.isArray(value) ? value.length === 0 : !value;
    if (field.validation?.required && isEmpty) {
      errors[field.id] = field.validation.requiredMessage || `${field.label} is required`;
      continue;
    }

    if (field.type === 'number' && value !== undefined && value !== null) {
      const numValue = Number(value);
      if (field.validation?.min !== undefined && numValue < field.validation.min) {
        errors[field.id] =
          field.validation.minMessage || `${field.label} must be at least ${field.validation.min}`;
      }
      if (field.validation?.max !== undefined && numValue > field.validation.max) {
        errors[field.id] =
          field.validation.maxMessage || `${field.label} must be at most ${field.validation.max}`;
      }
    }

    if (field.type === 'unit' && value?.value !== undefined && value?.value !== null && value.value !== '') {
      // min/max are expressed in the field's first-listed unit; convert
      // whatever unit the user currently has selected into that before comparing
      const canonicalUnit = field.units?.[0];
      const currentUnit = field.units?.find(u => u.value === value.unit);
      if (canonicalUnit && currentUnit) {
        const converted = convertBetweenUnits(
          Number(value.value),
          currentUnit.conversionFactor ?? 1,
          canonicalUnit.conversionFactor ?? 1
        );
        if (field.validation?.min !== undefined && converted < field.validation.min) {
          errors[field.id] =
            field.validation.minMessage || `${field.label} must be at least ${field.validation.min}`;
        }
        if (field.validation?.max !== undefined && converted > field.validation.max) {
          errors[field.id] =
            field.validation.maxMessage || `${field.label} must be at most ${field.validation.max}`;
        }
      }
    }

    if (field.validation?.pattern && value) {
      const regex = new RegExp(field.validation.pattern);
      if (!regex.test(String(value))) {
        errors[field.id] = field.validation.patternMessage || `${field.label} format is invalid`;
      }
    }
  }

  return { valid: Object.keys(errors).length === 0, errors };
}
