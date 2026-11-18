import { describe, it, expect } from 'vitest';
import { compareOperands, isBlank, operandValues } from '@/lib/forms/ruleOperands';
import type { EvaluationContext } from '@/lib/forms/types';

const ctx = (data: Record<string, unknown>): EvaluationContext => ({ formData: { s: data }, currentStep: 0 });
const um = (value: unknown, unit = 'um') => ({ value, unit });

describe('isBlank', () => {
  it.each([[undefined], [null], [''], [[]], [um('')], [um(null)]])('treats %j as blank', (v) => {
    expect(isBlank(v)).toBe(true);
  });
  it.each([[0], ['a'], [['x']], [um(0)]])('treats %j as answered', (v) => {
    expect(isBlank(v)).toBe(false);
  });
});

describe('operandValues', () => {
  const rows = [{ q: 2 }, { q: '' }, { q: 3 }, null];

  it('reads constants, with and without a unit', () => {
    expect(operandValues({ value: 5 }, ctx({}))).toEqual({ quantifier: 'one', values: [5] });
    expect(operandValues({ value: 5, unit: 'mil' }, ctx({}))).toEqual({ quantifier: 'one', values: [um(5, 'mil')] });
  });

  it('reads a field and gives null for a blank one', () => {
    expect(operandValues({ ref: 's.a' }, ctx({ a: 'x' }))).toEqual({ quantifier: 'one', values: ['x'] });
    expect(operandValues({ ref: 's.a' }, ctx({}))).toBeNull();
  });

  it('sums a child over the filled rows', () => {
    expect(operandValues({ ref: 's.g', aggregate: 'sum', child: 'q' }, ctx({ g: rows }))).toEqual({ quantifier: 'one', values: [5] });
  });

  it('lists child values for any and all', () => {
    expect(operandValues({ ref: 's.g', aggregate: 'all', child: 'q' }, ctx({ g: rows }))).toEqual({ quantifier: 'all', values: [2, 3] });
    expect(operandValues({ ref: 's.g', aggregate: 'any', child: 'q' }, ctx({ g: rows }))?.quantifier).toBe('any');
  });

  it('gives null when no row has the child or the ref is not a group', () => {
    expect(operandValues({ ref: 's.g', aggregate: 'sum', child: 'q' }, ctx({ g: [{}] }))).toBeNull();
    expect(operandValues({ ref: 's.g', aggregate: 'any', child: 'q' }, ctx({ g: 'x' }))).toBeNull();
  });
});

describe('compareOperands', () => {
  const one = (v: unknown) => ({ quantifier: 'one' as const, values: [v] });

  it('compares single values', () => {
    expect(compareOperands(one(1), 'lt', one(2))).toBe(true);
    expect(compareOperands(one(um(1, 'mm')), 'gt', one(um(999)))).toBe(true);
  });

  it('applies any and all on either side', () => {
    const many = (quantifier: 'any' | 'all') => ({ quantifier, values: [1, 5] });
    expect(compareOperands(many('any'), 'gt', one(4))).toBe(true);
    expect(compareOperands(many('all'), 'gt', one(4))).toBe(false);
    expect(compareOperands(one(3), 'lt', many('all'))).toBe(false);
    expect(compareOperands(one(3), 'lt', many('any'))).toBe(true);
  });
});
