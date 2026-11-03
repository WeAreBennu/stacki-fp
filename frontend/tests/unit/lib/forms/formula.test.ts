import { describe, it, expect } from 'vitest';
import { parseFormula, formulaRefs, evaluateFormula, FormulaError } from '@/lib/forms/formula';

const run = (source: string, values: Record<string, number | null> = {}) =>
  evaluateFormula(parseFormula(source), ref => (ref in values ? values[ref] : null));

describe('parseFormula / evaluateFormula', () => {
  it('computes numbers with the usual precedence', () => {
    expect(run('1 + 2 * 3')).toBe(7);
    expect(run('(1 + 2) * 3')).toBe(9);
    expect(run('10 - 4 - 3')).toBe(3);
    expect(run('12 / 3 / 2')).toBe(2);
    expect(run('.5 + 1.25')).toBe(1.75);
  });

  it('supports unary minus and plus', () => {
    expect(run('-3 + 5')).toBe(2);
    expect(run('2 * -(1 + 1)')).toBe(-4);
    expect(run('+4')).toBe(4);
  });

  it('reads dotted field references', () => {
    expect(run('dicing.x_index - dicing.street_width', { 'dicing.x_index': 500, 'dicing.street_width': 40 })).toBe(460);
    expect(run('build.dicing.dicing.x_index * 2', { 'build.dicing.dicing.x_index': 3 })).toBe(6);
  });

  it('supports min, max and round', () => {
    expect(run('min(3, 1, 2)')).toBe(1);
    expect(run('max(3, 1, 2)')).toBe(3);
    expect(run('round(2.5)')).toBe(3);
    expect(run('round(1.23456, 2)')).toBe(1.23);
    expect(run('round(min(s.a, s.b) / 3, 1)', { 's.a': 10, 's.b': 20 })).toBe(3.3);
  });

  it('is null while a reference has no value', () => {
    expect(run('s.a + 1', { 's.a': null })).toBeNull();
    expect(run('s.a + 1')).toBeNull();
    expect(run('-s.a')).toBeNull();
    expect(run('min(s.a, 1)')).toBeNull();
  });

  it('is null for a result that is not a finite number', () => {
    expect(run('1 / 0')).toBeNull();
    expect(run('0 / 0')).toBeNull();
  });

  it.each([
    ['', 'Formula is empty'],
    ['1 +', 'Unexpected end of formula'],
    ['(1 + 2', 'Expected ")"'],
    ['1 2', 'Unexpected "2" at 2'],
    ['* 2', 'Unexpected "*" at 0'],
    ['s.a; alert(1)', 'Unexpected character ";" at 3'],
    ['alert(1)', 'Unknown function "alert"'],
    ['min()', 'min needs at least one argument'],
    ['round(1, 2, 3)', 'round takes one or two arguments'],
    ['round(1, s.a)', 'round digits must be a whole number from 0 to 10'],
    ['round(1, 11)', 'round digits must be a whole number from 0 to 10'],
    ['1..2', 'Unexpected character "." at 1'],
    ['s.', 'Unexpected character "." at 1'],
    ['constructor', 'Unknown name "constructor"'],
  ])('rejects %j', (source, message) => {
    expect(() => parseFormula(source)).toThrow(new FormulaError(message));
  });
});

describe('formulaRefs', () => {
  it('lists each reference once, in order', () => {
    expect(formulaRefs(parseFormula('max(s.b, s.a) - s.b + round(-s.c, 1)'))).toEqual(['s.b', 's.a', 's.c']);
  });

  it('is empty for a formula with only numbers', () => {
    expect(formulaRefs(parseFormula('1 + 2'))).toEqual([]);
  });
});
