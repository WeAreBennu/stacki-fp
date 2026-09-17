import { describe, it, expect } from 'vitest';
import { evaluateOperator, evaluateConditions } from '@/lib/forms/conditionalLogic';
import type { EvaluationContext } from '@/lib/forms/types';

describe('evaluateOperator', () => {
  it('matches a value against a regex pattern', () => {
    expect(evaluateOperator('ABC123', 'regex', '^[A-Z]+\\d+$')).toBe(true);
  });

  it('does not match a value against a regex pattern', () => {
    expect(evaluateOperator('abc123', 'regex', '^[A-Z]+\\d+$')).toBe(false);
  });

  it('returns false for an invalid regex pattern instead of throwing', () => {
    expect(evaluateOperator('abc', 'regex', '(unterminated')).toBe(false);
  });
});

describe('evaluateConditions with a legacy flat array', () => {
  const context: EvaluationContext = {
    formData: { step_1: { a: true, b: false } },
    currentStep: 1,
  };

  it('requires all conditions to be true (implicit AND)', () => {
    const conditions = [
      { field: 'step_1.a', operator: 'eq' as const, value: true },
      { field: 'step_1.b', operator: 'eq' as const, value: true },
    ];

    expect(evaluateConditions(conditions, context)).toBe(false);
  });
});

describe('evaluateConditions with a ConditionGroup', () => {
  const context: EvaluationContext = {
    formData: { step_1: { a: true, b: false } },
    currentStep: 1,
  };

  it('requires all rules to be true under AND logic', () => {
    const group = {
      logic: 'AND' as const,
      rules: [
        { field: 'step_1.a', operator: 'eq' as const, value: true },
        { field: 'step_1.b', operator: 'eq' as const, value: true },
      ],
    };

    expect(evaluateConditions(group, context)).toBe(false);
  });

  it('requires only one rule to be true under OR logic', () => {
    const group = {
      logic: 'OR' as const,
      rules: [
        { field: 'step_1.a', operator: 'eq' as const, value: true },
        { field: 'step_1.b', operator: 'eq' as const, value: true },
      ],
    };

    expect(evaluateConditions(group, context)).toBe(true);
  });

  it('evaluates nested groups recursively', () => {
    const group = {
      logic: 'AND' as const,
      rules: [
        { field: 'step_1.a', operator: 'eq' as const, value: true },
        {
          logic: 'OR' as const,
          rules: [
            { field: 'step_1.b', operator: 'eq' as const, value: true },
            { field: 'step_1.a', operator: 'eq' as const, value: true },
          ],
        },
      ],
    };

    expect(evaluateConditions(group, context)).toBe(true);
  });
});
