import { describe, it, expect } from 'vitest';
import { evaluateOperator, evaluateConditions } from '@/lib/forms/conditionalLogic';
import type { ConditionGroup, EvaluationContext } from '@/lib/forms/types';

// Checkbox groups store an array of checked option values. The rule editor
// saves a single option value for eq/neq/in/contains, so each operator must
// treat an array field value as "one of the checked items".
describe('evaluateOperator with a checkbox group (array) value', () => {
  const checked = ['checkbox_item_1'];

  it('eq matches when the value is one of the checked items', () => {
    expect(evaluateOperator(checked, 'eq', 'checkbox_item_1')).toBe(true);
    expect(evaluateOperator(checked, 'eq', 'checkbox_item_2')).toBe(false);
  });

  it('neq matches only when the value is not checked', () => {
    expect(evaluateOperator(checked, 'neq', 'checkbox_item_2')).toBe(true);
    expect(evaluateOperator(checked, 'neq', 'checkbox_item_1')).toBe(false);
  });

  it('contains matches when the value is one of the checked items', () => {
    expect(evaluateOperator(checked, 'contains', 'checkbox_item_1')).toBe(true);
    expect(evaluateOperator(checked, 'contains', 'checkbox_item_2')).toBe(false);
  });

  it('in with a single saved value matches when that value is checked', () => {
    expect(evaluateOperator(checked, 'in', 'checkbox_item_1')).toBe(true);
    expect(evaluateOperator(checked, 'in', 'checkbox_item_2')).toBe(false);
  });

  it('in with a list matches when any listed value is checked', () => {
    expect(evaluateOperator(checked, 'in', ['checkbox_item_2', 'checkbox_item_1'])).toBe(true);
    expect(evaluateOperator(checked, 'in', ['checkbox_item_2'])).toBe(false);
  });

  it('falls through to scalar semantics for operators that are not set-based', () => {
    expect(evaluateOperator(['5'], 'gt', 3)).toBe(true);
    expect(evaluateOperator(['a', 'b'], 'gt', 3)).toBe(false);
  });

  it('nothing matches an empty selection except neq', () => {
    expect(evaluateOperator([], 'eq', 'checkbox_item_1')).toBe(false);
    expect(evaluateOperator([], 'in', 'checkbox_item_1')).toBe(false);
    expect(evaluateOperator([], 'contains', 'checkbox_item_1')).toBe(false);
    expect(evaluateOperator([], 'neq', 'checkbox_item_1')).toBe(true);
  });
});

describe('evaluateOperator in with a single saved value on a scalar field', () => {
  it('matches a select/radio value equal to the saved value', () => {
    expect(evaluateOperator('option_1', 'in', 'option_1')).toBe(true);
    expect(evaluateOperator('option_2', 'in', 'option_1')).toBe(false);
  });
});

describe('step branching on a checkbox group (Form A regression)', () => {
  const field = 'step_1.services';
  const step2a: ConditionGroup = { logic: 'AND', rules: [{ field, operator: 'eq', value: 'item_1' }] };
  const step2b: ConditionGroup = { logic: 'AND', rules: [{ field, operator: 'in', value: 'item_2' }] };
  const ctx = (services: string[]): EvaluationContext => ({ formData: { step_1: { services } }, currentStep: 1 });

  it('shows only the step whose item is checked', () => {
    expect(evaluateConditions(step2a, ctx(['item_1']))).toBe(true);
    expect(evaluateConditions(step2b, ctx(['item_1']))).toBe(false);
    expect(evaluateConditions(step2a, ctx(['item_2']))).toBe(false);
    expect(evaluateConditions(step2b, ctx(['item_2']))).toBe(true);
  });

  it('shows both steps when both items are checked', () => {
    expect(evaluateConditions(step2a, ctx(['item_1', 'item_2']))).toBe(true);
    expect(evaluateConditions(step2b, ctx(['item_1', 'item_2']))).toBe(true);
  });
});
