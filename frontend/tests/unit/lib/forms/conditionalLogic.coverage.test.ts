// Exercises conditionalLogic only through its public exports
// (evaluateCondition, evaluateConditions, shouldShowField, shouldShowStep,
// calculateFieldValue), so it does not depend on where operator handling lives.
import { describe, it, expect, vi, afterEach } from 'vitest';
import {
  evaluateCondition,
  evaluateConditions,
  shouldShowField,
  shouldShowStep,
  calculateFieldValue,
} from '@/lib/forms/conditionalLogic';
import type { ComparisonOperator, EvaluationContext } from '@/lib/forms/types';

const ctx = (formData: EvaluationContext['formData']): EvaluationContext => ({ formData, currentStep: 0 });

const check = (value: unknown, operator: ComparisonOperator, compare: unknown) =>
  evaluateCondition({ field: 's.f', operator, value: compare as any }, ctx({ s: { f: value } }));

afterEach(() => {
  vi.restoreAllMocks();
});

describe('conditionalLogic (coverage)', () => {
  describe('field references', () => {
    it('rejects a reference without a step and field part and warns about it', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

      expect(evaluateCondition({ field: 'no_dot', operator: 'eq', value: 'x' }, ctx({}))).toBe(false);
      expect(evaluateCondition({ field: '.f', operator: 'eq', value: 'x' }, ctx({}))).toBe(false);
      expect(warn).toHaveBeenCalledWith('Invalid field reference: no_dot');
    });

    it('is false when the referenced field has not been answered', () => {
      expect(evaluateCondition({ field: 's.f', operator: 'neq', value: 'x' }, ctx({ s: {} }))).toBe(false);
      expect(evaluateCondition({ field: 'missing.f', operator: 'neq', value: 'x' }, ctx({}))).toBe(false);
    });
  });

  describe('operators on single values', () => {
    it('neq', () => {
      expect(check('a', 'neq', 'b')).toBe(true);
      expect(check('a', 'neq', 'a')).toBe(false);
    });

    it('gte, lt and lte compare numerically, including numeric strings', () => {
      expect(check('5', 'gte', 5)).toBe(true);
      expect(check(4, 'gte', '5')).toBe(false);
      expect(check('10', 'lt', '9')).toBe(false);
      expect(check(2, 'lt', 9)).toBe(true);
      expect(check(5, 'lte', 5)).toBe(true);
      expect(check(6, 'lte', 5)).toBe(false);
    });

    it('contains matches a substring of a string value only', () => {
      expect(check('back grinding', 'contains', 'grind')).toBe(true);
      expect(check('dicing', 'contains', 'grind')).toBe(false);
      expect(check(1234, 'contains', 23)).toBe(false);
      expect(check(null, 'contains', 'x')).toBe(false);
    });

    it('an unknown operator never matches and warns', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

      expect(check('a', 'like' as ComparisonOperator, 'a')).toBe(false);
      expect(warn).toHaveBeenCalledWith('Unknown operator: like');
    });
  });

  describe('operators on multi-select values', () => {
    it('falls back to the scalar comparison for operators the multi-select rules do not define', () => {
      expect(check([3], 'gt', 2)).toBe(true);
      expect(check(['abc'], 'regex', '^a')).toBe(true);
      expect(check(['x', 'y'], 'eq', 'y')).toBe(true);
    });
  });

  describe('evaluateConditions and visibility', () => {
    it('shows a field or step that has no conditions', () => {
      expect(evaluateConditions(undefined, ctx({}))).toBe(true);
      expect(shouldShowField({}, ctx({}))).toBe(true);
      expect(shouldShowStep({}, ctx({}))).toBe(true);
    });

    it('treats an empty legacy condition list as always visible', () => {
      expect(evaluateConditions([], ctx({}))).toBe(true);
      expect(shouldShowField({ showIf: [] }, ctx({}))).toBe(true);
      expect(shouldShowStep({ showIf: [] }, ctx({}))).toBe(true);
    });

    it('AND-combines a legacy condition list', () => {
      const data = ctx({ s: { a: 1, b: 2 } });
      expect(
        evaluateConditions(
          [
            { field: 's.a', operator: 'eq', value: 1 },
            { field: 's.b', operator: 'lte', value: 1 },
          ],
          data
        )
      ).toBe(false);
    });
  });

  describe('calculateFieldValue', () => {
    it('returns null while a dependency is missing or null', () => {
      expect(calculateFieldValue('s.a + s.b', ['s.a', 's.b'], ctx({ s: { a: 1 } }))).toBeNull();
      expect(calculateFieldValue('s.a + s.b', ['s.a', 's.b'], ctx({ s: { a: 1, b: null } }))).toBeNull();
    });

    it('computes a formula over the dependency values', () => {
      expect(calculateFieldValue('(s.a + s.b) * 2', ['s.a', 's.b'], ctx({ s: { a: '1.5', b: 2 } }))).toBe(7);
    });

    it('refuses a formula with anything but numbers and arithmetic, returning null', () => {
      const error = vi.spyOn(console, 'error').mockImplementation(() => {});

      expect(calculateFieldValue('s.a; alert(1)', ['s.a'], ctx({ s: { a: 1 } }))).toBeNull();
      expect(error).toHaveBeenCalledWith('Formula evaluation error:', expect.any(Error));
      expect((error.mock.calls[0][1] as Error).message).toBe('Unexpected character ";" at 3');
    });

    it('supports min, max and round', () => {
      const context = ctx({ s: { a: 10, b: 3 } });

      expect(calculateFieldValue('round(max(s.a, s.b) / min(s.a, s.b), 2)', ['s.a', 's.b'], context)).toBe(3.33);
    });

    it('reads references from the flow scope, like conditions do', () => {
      const context: EvaluationContext = {
        formData: { dicing: { street: 40 } },
        currentStep: 0,
        scope: { build: { meta: {} as any, modules: { wafer: { wafer: { x_index: 500 } } } } } as any,
      };

      expect(calculateFieldValue('build.wafer.wafer.x_index - dicing.street', [], context)).toBe(460);
    });

    it('is null when the formula divides by zero', () => {
      expect(calculateFieldValue('s.a / s.b', ['s.a', 's.b'], ctx({ s: { a: 1, b: 0 } }))).toBeNull();
    });

    it('refuses a dependency value that is not a number', () => {
      vi.spyOn(console, 'error').mockImplementation(() => {});

      expect(calculateFieldValue('s.a + 1', ['s.a'], ctx({ s: { a: 'abc' } }))).toBeNull();
    });
  });
});
