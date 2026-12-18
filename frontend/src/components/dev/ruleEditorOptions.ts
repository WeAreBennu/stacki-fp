// Static option lists and small FieldRule helpers for the rule editor UI.
import { uniqueFieldId } from '@/lib/forms/fieldUtils';
import type { RuleFieldOption } from '@/lib/forms/ruleFieldCatalog';
import type { FieldRule } from '@/lib/forms/ruleTypes';
import type { FormField, FormStep } from '@/lib/forms/types';
import type { SelectOption } from './LabeledSelect';

export const OPERATOR_OPTIONS: SelectOption[] = [
  { value: 'eq', label: '= (equal to)' },
  { value: 'neq', label: '!= (not equal to)' },
  { value: 'lt', label: '< (less than)' },
  { value: 'lte', label: '<= (less than or equal to)' },
  { value: 'gt', label: '> (greater than)' },
  { value: 'gte', label: '>= (greater than or equal to)' },
];

export const SEVERITY_OPTIONS: SelectOption[] = [
  { value: 'error', label: 'Block submit' },
  { value: 'review', label: 'Submit for QP review' },
  { value: 'warning', label: 'Warn only' },
];

export const DEFAULT_UNITS = ['um', 'mil', 'mm', 'in'];

export const isAnswerableField = (field: FormField): boolean => field.type !== 'info' && field.type !== 'group';

export const sourceRefOf = (rule: FieldRule, stepId: string): string =>
  rule.left && 'ref' in rule.left ? rule.left.ref : `${stepId}.${rule.field}`;

export const targetRefOf = (rule: FieldRule): string => ('ref' in rule.right ? rule.right.ref : '');

export function withOption(options: readonly SelectOption[], value: string): SelectOption[] {
  return options.some((option) => option.value === value) ? [...options] : [{ value, label: value }, ...options];
}

export function anchorOptionsOf(step: FormStep, currentField: string): SelectOption[] {
  const options = step.fields.filter(isAnswerableField).map((field) => ({ value: field.id, label: field.label }));
  return withOption(options, currentField);
}

export function createEmptyRule(step: FormStep, catalog: readonly RuleFieldOption[]): FieldRule {
  const anchor = step.fields.find(isAnswerableField) as FormField;
  const sourceRef = `${step.id}.${anchor.id}`;
  const targetRef = catalog.find((item) => item.ref !== sourceRef)?.ref ?? sourceRef;
  const id = uniqueFieldId('rule', (step.rules ?? []).map((rule) => rule.id));
  return { id, field: anchor.id, operator: 'lte', right: { ref: targetRef }, severity: 'warning', message: '' };
}
