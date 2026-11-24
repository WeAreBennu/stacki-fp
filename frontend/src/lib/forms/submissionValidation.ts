// Server-side submission/draft validation
//
// stepValidation.ts (required/min/max/pattern) and the conditional-logic
// evaluator only ever ran client-side - the submit/draft API routes
// accepted whatever JSON body was posted with no structural checks at
// all. This module validates a full submission (or a partial draft)
// against its form schema server-side, so client-side validation can no
// longer be bypassed by calling the API directly.

import type { FormField, FormSchema, FormStep, ValidationResult, EvaluationContext } from './types';
import { isItarOrder } from '@/lib/flows/itar';
import type { FlowScope } from '@/lib/flows/types';
import { validateStepFields } from './stepValidation';
import { evaluateConditions } from './conditionalLogic';
import { computeCalculatedField } from './calculatedField';
import { stripEmptyRows, validateDraftGroup, validateGroupRows } from './groupValidation';
import { validateGroupRules } from './groupRules';
import { checkOptionMembership } from './optionMembership';
import { checkUnavailableOptions } from './optionVisibility';
import { toggleKeyOf, validateToggleState } from './groupToggles';
import { evaluateStepRules } from './rules';
import { unsureKeyOf, unsureMessage } from './unsure';
import type { RuleResult } from './ruleTypes';

export interface SubmissionValidationResult extends ValidationResult {
  // The submitted data with any calculated fields overwritten by the
  // server-recomputed value - a submitted calculated field is never
  // trusted, only ever used as a display hint on the client.
  data: Record<string, Record<string, any>>;
  // Rule results that do not block (review and warning), keyed "<step id>.<field key>".
  warnings: RuleResult[];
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

// Keys a step may carry: its fields (an info block holds none), the toggle
// state of each group and the "not sure" choice of a field that offers it.
function addKnownKeys(stepId: string, fields: FormField[], knownKeys: Set<string>) {
  for (const field of fields) {
    if (field.type === 'info') continue;
    knownKeys.add(`${stepId}.${field.id}`);
    if (field.type === 'group') knownKeys.add(`${stepId}.${toggleKeyOf(field.id)}`);
    if (field.allowUnsure) knownKeys.add(`${stepId}.${unsureKeyOf(field.id)}`);
  }
}

// An unsure answer (#122) is not checked and keeps no value: it is flagged
// for QP review, which never blocks. A choice that is not a boolean is refused.
function checkUnsure(
  field: FormField,
  stepId: string,
  stepData: Record<string, any>,
  out: { errors: Record<string, string>; warnings: RuleResult[]; corrected: Record<string, any> },
): boolean {
  if (!field.allowUnsure) return false;
  const key = unsureKeyOf(field.id);
  const flag = stepData[key];
  if (flag !== undefined && typeof flag !== 'boolean') {
    out.errors[`${stepId}.${key}`] = `${field.label} has an invalid value`;
    return false;
  }
  if (flag !== true) return false;
  delete out.corrected[field.id];
  out.warnings.push({ ruleId: 'unsure', key: `${stepId}.${field.id}`, severity: 'review', message: unsureMessage(field.label) });
  return true;
}

// Empty group rows are never stored, also for a hidden group or step.
function withoutEmptyRows(fields: FormField[], stepData: Record<string, any>): Record<string, any> {
  const out = { ...stepData };
  for (const field of fields) {
    if (field.type === 'group' && Array.isArray(out[field.id])) out[field.id] = stripEmptyRows(out[field.id]);
  }
  return out;
}

// Rule errors join the field errors (a field's own error comes first);
// review flags and warnings are collected apart and never block.
function addRuleResults(
  results: RuleResult[],
  stepId: string,
  errors: Record<string, string>,
  warnings: RuleResult[]
): void {
  for (const result of results) {
    const key = `${stepId}.${result.key}`;
    if (result.severity !== 'error') warnings.push({ ...result, key });
    else if (!(key in errors)) errors[key] = result.message;
  }
}

export function validateSubmission(
  schema: FormSchema,
  data: Record<string, Record<string, any>>,
  scope?: FlowScope
): SubmissionValidationResult {
  const errors: Record<string, string> = {};
  const warnings: RuleResult[] = [];
  const visibleSteps: FormStep[] = [];
  const correctedData: Record<string, Record<string, any>> = {};
  const knownKeys = new Set<string>();
  const context: EvaluationContext = { formData: data, currentStep: 0, scope };

  for (const step of schema.steps) {
    correctedData[step.id] = withoutEmptyRows(step.fields, data[step.id] || {});
    addKnownKeys(step.id, step.fields, knownKeys);

    if (!evaluateConditions(step.showIf, context)) {
      continue;
    }

    const activeFields: FormField[] = [];
    for (const field of step.fields) {
      if (field.calculate) {
        const computed = computeCalculatedField(field, context);
        if (computed !== null) {
          correctedData[step.id][field.id] = computed;
        } else {
          delete correctedData[step.id][field.id];
        }
        continue;
      }

      if (!evaluateConditions(field.showIf, context) || field.type === 'info') {
        continue;
      }

      const stepData = data[step.id] || {};
      if (checkUnsure(field, step.id, stepData, { errors, warnings, corrected: correctedData[step.id] })) {
        continue;
      }

      if (field.type === 'group') {
        const key = `${step.id}.${field.id}`;
        const toggles = data[step.id]?.[toggleKeyOf(field.id)];
        validateToggleState(field, toggles, `${key}__toggles`, errors);
        const state = toggles && typeof toggles === 'object' ? toggles : undefined;
        const rows = validateGroupRows(field, data[step.id]?.[field.id], key, errors, state, data);
        validateGroupRules(field, rows, key, errors, data[step.id] || {});
        correctedData[step.id][field.id] = rows;
        continue;
      }

      const key = `${step.id}.${field.id}`;
      checkOptionMembership(field, data[step.id]?.[field.id], errors, key);
      if (!(key in errors)) checkUnavailableOptions(field, data[step.id]?.[field.id], context, errors, key);
      activeFields.push(field);
    }

    const stepResult = validateStepFields(activeFields, data[step.id] || {}, {
      skipFileRequired: isItarOrder(scope),
    });
    for (const [fieldId, message] of Object.entries(stepResult.errors)) {
      errors[`${step.id}.${fieldId}`] = message;
    }
    visibleSteps.push(step);
  }

  // Rules read the corrected data, so calculated fields hold the server value.
  const corrected: EvaluationContext = { ...context, formData: correctedData };
  for (const step of visibleSteps) {
    addRuleResults(evaluateStepRules(step, corrected), step.id, errors, warnings);
  }

  Object.assign(errors, findUnknownFieldErrors(data, knownKeys));

  return { valid: Object.keys(errors).length === 0, errors, data: correctedData, warnings };
}

// Drafts may be incomplete: minRows and required are not applied, and empty
// rows are kept so the UI can restore them. Shape, limits, option values and
// toggle state are still checked.
export function validateDraftData(
  schema: FormSchema,
  data: Record<string, Record<string, any>>
): ValidationResult {
  const knownKeys = new Set<string>();
  for (const step of schema.steps) addKnownKeys(step.id, step.fields, knownKeys);
  const errors = findUnknownFieldErrors(data, knownKeys);

  for (const step of schema.steps) {
    const stepData = data[step.id] || {};
    for (const field of step.fields) {
      const key = `${step.id}.${field.id}`;
      if (field.type === 'group') {
        validateDraftGroup(field, stepData[field.id], key, errors);
        validateToggleState(field, stepData[toggleKeyOf(field.id)], `${key}__toggles`, errors);
      } else {
        checkOptionMembership(field, stepData[field.id], errors, key);
      }
    }
  }

  return { valid: Object.keys(errors).length === 0, errors };
}
