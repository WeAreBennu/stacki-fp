import { describe, it, expect } from 'vitest';
import { parseFormula } from '@/lib/forms/formula';
import {
  getFormulaFields,
  insertFormulaToken,
  isCalculableField,
  testFormula,
  validateFormula,
} from '@/lib/forms/formulaValidation';
import type { FormStep } from '@/lib/forms/types';

const steps: FormStep[] = [
  {
    id: 'dicing',
    title: 'Dicing',
    fields: [
      { id: 'x_index', type: 'unit', label: 'X index' },
      { id: 'street', type: 'unit', label: 'Street width' },
      { id: 'count', type: 'number', label: 'Wafer count' },
      { id: 'notes', type: 'text', label: 'Notes' },
      { id: 'retired', type: 'number', label: 'Retired', disabled: true },
      { id: 'final_x', type: 'unit', label: 'Final X' },
    ],
  },
  {
    id: 'summary',
    title: 'Summary',
    fields: [
      { id: 'area', type: 'number', label: 'Area', calculate: { formula: 'dicing.final_x * 2', dependencies: ['dicing.final_x'] } },
      { id: 'total', type: 'number', label: 'Total', calculate: { formula: 'summary.area + 1', dependencies: ['summary.area'] } },
      { id: 'broken', type: 'number', label: 'Broken', calculate: { formula: '1 +', dependencies: [] } },
      { id: 'shared_a', type: 'number', label: 'Shared A', calculate: { formula: 'dicing.count + 1', dependencies: ['dicing.count'] } },
    ],
  },
];

describe('isCalculableField', () => {
  it('returns true for number and unit fields only', () => {
    expect(isCalculableField({ type: 'number' })).toBe(true);
    expect(isCalculableField({ type: 'unit' })).toBe(true);
    expect(isCalculableField({ type: 'text' })).toBe(false);
    expect(isCalculableField({ type: 'group' })).toBe(false);
  });
});

describe('getFormulaFields', () => {
  it('excludes self, disabled, and non-numeric fields and includes step title when multi-step', () => {
    const result = getFormulaFields(steps, 'dicing.final_x');
    expect(result.map((f) => f.ref)).toEqual([
      'dicing.x_index',
      'dicing.street',
      'dicing.count',
      'summary.area',
      'summary.total',
      'summary.broken',
      'summary.shared_a',
    ]);
    expect(result[0].label).toBe('Dicing / X index (dicing.x_index)');
  });

  it('omits step title prefix when there is only one step', () => {
    const result = getFormulaFields([steps[0]], 'dicing.final_x');
    expect(result[0].label).toBe('X index (dicing.x_index)');
  });
});

describe('validateFormula', () => {
  it('accepts valid formulas and returns unique refs in order', () => {
    const res = validateFormula('round(dicing.x_index - dicing.street, 2) + dicing.x_index', steps, 'dicing.final_x');
    expect(res.valid).toBe(true);
    expect(res.refs).toEqual(['dicing.x_index', 'dicing.street']);
  });

  it('allows cross-module 3-part references whose first part is not a local step', () => {
    const res = validateFormula('build.dicing.dicing.x_index * 2', steps, 'dicing.final_x');
    expect(res.valid).toBe(true);
    expect(res.refs).toEqual(['build.dicing.dicing.x_index']);
  });

  it('rejects empty, syntax errors, unknown functions, and bad arity', () => {
    expect(validateFormula('', steps, 'dicing.final_x')).toMatchObject({ valid: false, error: 'Formula is empty' });
    expect(validateFormula('1 +', steps, 'dicing.final_x')).toMatchObject({ valid: false, error: 'Unexpected end of formula' });
    expect(validateFormula('foo(1)', steps, 'dicing.final_x')).toMatchObject({ valid: false, error: 'Unknown function "foo"' });
    expect(validateFormula('min()', steps, 'dicing.final_x')).toMatchObject({ valid: false, error: 'min needs at least one argument' });
    expect(validateFormula('round(1, 2, 3)', steps, 'dicing.final_x')).toMatchObject({ valid: false, error: 'round takes one or two arguments' });
  });

  it('rejects self-reference', () => {
    expect(validateFormula('dicing.final_x + 1', steps, 'dicing.final_x')).toMatchObject({
      valid: false,
      error: 'Formula cannot reference this field itself.',
    });
  });

  it('rejects unknown local field and step references', () => {
    expect(validateFormula('dicing.missing + 1', steps, 'dicing.final_x')).toMatchObject({
      valid: false,
      error: 'Unknown field reference "dicing.missing".',
    });
    expect(validateFormula('other_step.value', steps, 'dicing.final_x')).toMatchObject({
      valid: false,
      error: 'Unknown field reference "other_step.value".',
    });
    expect(validateFormula('dicing.x_index.extra', steps, 'dicing.final_x')).toMatchObject({
      valid: false,
      error: 'Unknown field reference "dicing.x_index.extra".',
    });
  });

  it('rejects non-numeric local field references', () => {
    expect(validateFormula('dicing.notes + 1', steps, 'dicing.final_x')).toMatchObject({
      valid: false,
      error: 'Field "dicing.notes" is not a number or unit field.',
    });
  });

  it('detects direct and indirect circular dependencies', () => {
    expect(validateFormula('summary.area + 1', steps, 'dicing.final_x')).toMatchObject({
      valid: false,
      error: 'Circular dependency detected: dicing.final_x -> summary.area -> dicing.final_x.',
    });
    expect(validateFormula('summary.total + 1', steps, 'dicing.final_x')).toMatchObject({
      valid: false,
      error: 'Circular dependency detected: dicing.final_x -> summary.total -> summary.area -> dicing.final_x.',
    });
  });

  it('handles diamond graphs and broken formulas on referenced fields without throwing', () => {
    const res = validateFormula('summary.shared_a + dicing.count + summary.broken', steps, 'dicing.final_x');
    expect(res.valid).toBe(true);
  });
});

describe('testFormula', () => {
  it('returns incomplete when any sample is missing or blank', () => {
    const tree = parseFormula('dicing.x_index - dicing.street');
    expect(testFormula(tree, ['dicing.x_index', 'dicing.street'], { 'dicing.x_index': '500' })).toEqual({ status: 'incomplete' });
    expect(testFormula(tree, ['dicing.x_index', 'dicing.street'], { 'dicing.x_index': '500', 'dicing.street': '   ' })).toEqual({ status: 'incomplete' });
  });

  it('returns error for non-finite sample input or division by zero', () => {
    const tree = parseFormula('dicing.x_index / dicing.street');
    expect(testFormula(tree, ['dicing.x_index', 'dicing.street'], { 'dicing.x_index': 'abc', 'dicing.street': '2' })).toEqual({
      status: 'error',
      message: 'Enter a valid number for dicing.x_index.',
    });
    expect(testFormula(tree, ['dicing.x_index', 'dicing.street'], { 'dicing.x_index': '10', 'dicing.street': '0' })).toEqual({
      status: 'error',
      message: 'Cannot compute result (for example, division by zero).',
    });
  });

  it('computes valid results and rounds floating point noise', () => {
    expect(testFormula(parseFormula('dicing.x_index + dicing.street'), ['dicing.x_index', 'dicing.street'], { 'dicing.x_index': '0.1', 'dicing.street': '0.2' })).toEqual({
      status: 'ok',
      value: 0.3,
    });
    expect(testFormula(parseFormula('round(min(10, 4) / 3, 2)'), [], {})).toEqual({ status: 'ok', value: 1.33 });
  });
});

describe('insertFormulaToken', () => {
  it('inserts at cursor, replaces selection, and honors custom cursor offset', () => {
    expect(insertFormulaToken('a + b', ' * c', 5, 5)).toEqual({ value: 'a + b * c', cursor: 9 });
    expect(insertFormulaToken('a + b', '-', 2, 3)).toEqual({ value: 'a - b', cursor: 3 });
    expect(insertFormulaToken('', 'round()', 0, 0, 6)).toEqual({ value: 'round()', cursor: 6 });
  });
});
