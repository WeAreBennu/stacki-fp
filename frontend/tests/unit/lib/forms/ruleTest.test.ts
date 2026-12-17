import { describe, it, expect } from 'vitest';
import { evaluateRuleSample, isEditableFieldRule } from '@/lib/forms/ruleTest';
import type { FieldRule } from '@/lib/forms/ruleTypes';

describe('isEditableFieldRule', () => {
  const base: FieldRule = {
    id: 'r1',
    field: 'a',
    operator: 'lte',
    right: { ref: 's.b' },
    severity: 'error',
    message: 'Must be <= b',
  };

  it('returns true for implicit left and plain ref right', () => {
    expect(isEditableFieldRule(base)).toBe(true);
  });

  it('returns true for explicit plain ref left and right', () => {
    expect(isEditableFieldRule({ ...base, left: { ref: 'x.y' } })).toBe(true);
  });

  it('returns false when right is a constant or aggregate', () => {
    expect(isEditableFieldRule({ ...base, right: { value: 10 } })).toBe(false);
    expect(isEditableFieldRule({ ...base, right: { ref: 'g', aggregate: 'total' } })).toBe(false);
  });

  it('returns false when left is a constant or aggregate', () => {
    expect(isEditableFieldRule({ ...base, left: { value: 5 } })).toBe(false);
    expect(isEditableFieldRule({ ...base, left: { ref: 'g', aggregate: 'sum', child: 'c' } })).toBe(false);
  });
});

describe('evaluateRuleSample', () => {
  it('returns incomplete when either sample value is blank', () => {
    expect(evaluateRuleSample('lte', 'error', 'Bad', { sourceValue: '', targetValue: '10' }).status).toBe('incomplete');
    expect(evaluateRuleSample('lte', 'error', 'Bad', { sourceValue: '10', targetValue: '  ' }).status).toBe('incomplete');
  });

  it('evaluates numeric operators and rejects non-numeric input', () => {
    expect(evaluateRuleSample('lte', 'error', 'Too thick', { sourceValue: '200', targetValue: '300' })).toEqual({
      status: 'pass',
      summary: 'Rule passes for these sample values.',
    });
    expect(evaluateRuleSample('lt', 'warning', 'Too thick', { sourceValue: '400', targetValue: '300' })).toEqual({
      status: 'fail',
      severity: 'warning',
      message: 'Too thick',
    });
    expect(evaluateRuleSample('gt', 'error', '   ', { sourceValue: '1', targetValue: '2' })).toEqual({
      status: 'fail',
      severity: 'error',
      message: 'Rule fails for these sample values.',
    });
    expect(evaluateRuleSample('gte', 'error', 'Bad', { sourceValue: 'abc', targetValue: '2' }).status).toBe('invalid');
    expect(evaluateRuleSample('lte', 'error', 'Bad', { sourceValue: '2', targetValue: 'xyz' }).status).toBe('invalid');
  });

  it('converts compatible units before comparing', () => {
    // 1 mm = 1000 um > 500 um
    expect(
      evaluateRuleSample('lt', 'error', 'Too thick', {
        sourceValue: '500',
        sourceUnit: 'um',
        sourceIsUnit: true,
        targetValue: '1',
        targetUnit: 'mm',
        targetIsUnit: true,
      }),
    ).toEqual({ status: 'pass', summary: 'Rule passes for these sample values.' });

    // 1000 um == 1 mm
    expect(
      evaluateRuleSample('eq', 'error', 'Must match', {
        sourceValue: '1000',
        sourceUnit: 'um',
        sourceIsUnit: true,
        targetValue: '1',
        targetUnit: 'mm',
        targetIsUnit: true,
      }).status,
    ).toBe('pass');
  });

  it('rejects invalid unit values, unknown units, and mismatched unit families', () => {
    expect(
      evaluateRuleSample('eq', 'error', 'Bad', {
        sourceValue: 'nope',
        sourceUnit: 'um',
        sourceIsUnit: true,
        targetValue: '1',
        targetUnit: 'mm',
        targetIsUnit: true,
      }).status,
    ).toBe('invalid');

    expect(
      evaluateRuleSample('eq', 'error', 'Bad', {
        sourceValue: '1',
        sourceUnit: 'unknown',
        sourceIsUnit: true,
        targetValue: '1',
        targetUnit: 'mm',
        targetIsUnit: true,
      }).status,
    ).toBe('invalid');

    expect(
      evaluateRuleSample('eq', 'error', 'Bad', {
        sourceValue: '1',
        sourceUnit: 'um',
        sourceIsUnit: true,
        targetValue: '1',
        targetUnit: 'g',
        targetIsUnit: true,
      }),
    ).toEqual({
      status: 'invalid',
      reason: 'Cannot compare um and g (different unit families).',
    });
  });

  it('compares plain strings for eq and neq', () => {
    expect(evaluateRuleSample('eq', 'error', 'Mismatch', { sourceValue: 'combo', targetValue: 'combo' }).status).toBe('pass');
    expect(evaluateRuleSample('neq', 'error', 'Must differ', { sourceValue: 'a', targetValue: 'a' }).status).toBe('fail');
  });
});
