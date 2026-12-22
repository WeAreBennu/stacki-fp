// Per-step field validation
// Validates the values entered for one form step against each field's rules

import type { FormField, ValidationResult } from './types';
import { checkPin1Value, isPin1OrientationValue } from './pin1Orientation';
import { checkUnitField } from './unitLimits';
import { isUnitValue, numberOf } from './unitValues';
import { isUnsure } from './unsure';

export function validateStepFields(
  fields: FormField[],
  stepData: Record<string, any>,
  options?: { skipFileRequired?: boolean; skipRequired?: boolean },
): ValidationResult {
  const errors: Record<string, string> = {};

  for (const field of fields) {
    // An info block holds no answer; an unsure answer goes to QP (#122).
    if (field.type === 'info' || isUnsure(field, stepData)) continue;
    const value = stepData?.[field.id];

    // A unit value without a number ({ value: '', unit: 'um' }) is empty too
    const isEmpty = Array.isArray(value)
      ? value.length === 0
      : field.type === 'pin1_orientation'
        ? !isPin1OrientationValue(value)
        : isUnitValue(value) ? numberOf(value.value) === null : !value;
    if (field.validation?.required && isEmpty) {
      if (options?.skipRequired) continue;
      if (field.type === 'file' && options?.skipFileRequired) continue;
      errors[field.id] = field.validation.requiredMessage || `${field.label} is required`;
      continue;
    }

    if (field.type === 'number' && value !== undefined && value !== null) {
      const numValue = Number(value);
      if (field.validation?.integer && !Number.isInteger(numValue)) {
        errors[field.id] = `${field.label} must be a whole number`;
      }
      if (field.validation?.min !== undefined && numValue < field.validation.min) {
        errors[field.id] =
          field.validation.minMessage || `${field.label} must be at least ${field.validation.min}`;
      }
      if (field.validation?.max !== undefined && numValue > field.validation.max) {
        errors[field.id] =
          field.validation.maxMessage || `${field.label} must be at most ${field.validation.max}`;
      }
    }

    if (field.type === 'unit') {
      const unitError = checkUnitField(field, value);
      if (unitError) errors[field.id] = unitError;
    }

    // While entering answers (skipRequired) a half-made pick is not an error yet.
    if (field.type === 'pin1_orientation' && !options?.skipRequired) {
      const pin1Error = checkPin1Value(field.label, value);
      if (pin1Error) errors[field.id] = pin1Error;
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
