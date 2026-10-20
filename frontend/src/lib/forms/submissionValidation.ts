// Server-side submission/draft validation
//
// stepValidation.ts (required/min/max/pattern) and the conditional-logic
// evaluator only ever ran client-side - the submit/draft API routes
// accepted whatever JSON body was posted with no structural checks at
// all. This module validates a full submission (or a partial draft)
// against its form schema server-side, so client-side validation can no
// longer be bypassed by calling the API directly.

import type { FormField, FormSchema, ValidationResult } from './types';
import { validateStepFields } from './stepValidation';
import { evaluateConditions, calculateFieldValue } from './conditionalLogic';
import { validateGroupRows } from './groupValidation';

export interface SubmissionValidationResult extends ValidationResult {
  // The submitted data with any calculated fields overwritten by the
  // server-recomputed value - a submitted calculated field is never
  // trusted, only ever used as a display hint on the client.
  data: Record<string, Record<string, any>>;
}

function checkOptionMembership(
  field: FormField,
  value: unknown,
  errors: Record<string, string>,
  key: string
): void {
  if (!field.options || field.options.length === 0) return;
  if (value === undefined || value === null || value === '') return;

  const allowed = new Set(field.options.map(o => o.value));
  const values = Array.isArray(value) ? value : [value];
  for (const v of values) {
    if (!allowed.has(v)) {
      errors[key] = `${field.label} has an invalid value`;
      return;
    }
  }
}

function buildFieldIndex(schema: FormSchema): Map<string, FormField> {
  const index = new Map<string, FormField>();
  for (const step of schema.steps) {
    for (const field of step.fields) {
      index.set(`${step.id}.${field.id}`, field);
    }
  }
  return index;
}

function findUnknownFieldErrors(
  data: Record<string, Record<string, any>>,
  knownKeys: Set<string>
): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const [stepId, stepData] of Object.entries(data)) {
    for (const fieldId of Object.keys(stepData || {})) {
      const key = `${stepId}.${fieldId}`;
      if (!knownKeys.has(key)) {
        errors[key] = `Unknown field: ${key}`;
      }
    }
  }
  return errors;
}

export function validateSubmission(
  schema: FormSchema,
  data: Record<string, Record<string, any>>
): SubmissionValidationResult {
  const errors: Record<string, string> = {};
  const correctedData: Record<string, Record<string, any>> = {};
  const knownKeys = new Set<string>();
  const context = { formData: data, currentStep: 0 };

  for (const step of schema.steps) {
    correctedData[step.id] = { ...(data[step.id] || {}) };
    for (const field of step.fields) {
      knownKeys.add(`${step.id}.${field.id}`);
    }

    if (!evaluateConditions(step.showIf, context)) {
      continue;
    }

    const activeFields: FormField[] = [];
    for (const field of step.fields) {
      if (field.calculate) {
        const computed = calculateFieldValue(field.calculate.formula, field.calculate.dependencies, context);
        if (computed !== null) {
          correctedData[step.id][field.id] = computed;
        }
        continue;
      }

      if (!evaluateConditions(field.showIf, context)) {
        continue;
      }

      if (field.type === 'group') {
        const key = `${step.id}.${field.id}`;
        correctedData[step.id][field.id] = validateGroupRows(field, data[step.id]?.[field.id], key, errors);
        continue;
      }

      checkOptionMembership(field, data[step.id]?.[field.id], errors, `${step.id}.${field.id}`);
      activeFields.push(field);
    }

    const stepResult = validateStepFields(activeFields, data[step.id] || {});
    for (const [fieldId, message] of Object.entries(stepResult.errors)) {
      errors[`${step.id}.${fieldId}`] = message;
    }
  }

  Object.assign(errors, findUnknownFieldErrors(data, knownKeys));

  return { valid: Object.keys(errors).length === 0, errors, data: correctedData };
}

export function validateDraftData(
  schema: FormSchema,
  data: Record<string, Record<string, any>>
): ValidationResult {
  const fieldIndex = buildFieldIndex(schema);
  const errors = findUnknownFieldErrors(data, new Set(fieldIndex.keys()));

  for (const [stepId, stepData] of Object.entries(data)) {
    for (const [fieldId, value] of Object.entries(stepData || {})) {
      const key = `${stepId}.${fieldId}`;
      const field = fieldIndex.get(key);
      if (field) {
        checkOptionMembership(field, value, errors, key);
      }
    }
  }

  return { valid: Object.keys(errors).length === 0, errors };
}
