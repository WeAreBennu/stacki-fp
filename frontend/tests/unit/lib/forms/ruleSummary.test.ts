import { describe, it, expect } from 'vitest';
import { describeRule, operandText } from '@/lib/forms/ruleSummary';
import type { FieldRule } from '@/lib/forms/ruleTypes';
import type { FormStep } from '@/lib/forms/types';

const step: FormStep = {
  id: 'sealing', title: 'Sealing',
  fields: [
    { id: 'height', type: 'unit', label: 'Package height' },
    { id: 'configs', type: 'group', label: 'Configs', children: [{ id: 'lid', type: 'select', label: 'Lid' }] },
  ],
};
const base: FieldRule = { id: 'r', field: 'height', operator: 'gt', right: { ref: 'build.dieInfo.die.die_thickness' }, severity: 'error', message: 'm' };

describe('describeRule', () => {
  it('names the anchor field and the operator', () => {
    expect(describeRule(base, step)).toBe('Package height must be greater than build.dieInfo.die.die_thickness');
  });

  it('says where an explicit left operand shows, and when it is conditional', () => {
    const rule: FieldRule = { ...base, left: { ref: 'x.y' }, operator: 'lte', right: { value: 305, unit: 'um' }, when: [] };
    expect(describeRule(rule, step)).toBe('x.y must be at most 305 um, shown on Package height (only when its condition holds)');
  });

  it('names row anchors, and falls back to ids for unknown fields', () => {
    expect(describeRule({ ...base, field: 'configs.lid', operator: 'eq', right: { value: 'combo' } }, step))
      .toBe('Lid (each row) must be equal to combo');
    expect(describeRule({ ...base, field: 'configs.nope', operator: 'neq' }, step)).toMatch(/^nope \(each row\) must be different from/);
    expect(describeRule({ ...base, field: 'gone.nope', operator: 'gte' }, step)).toMatch(/^nope \(each row\) must be at least/);
    expect(describeRule({ ...base, field: 'gone', operator: 'lt' }, step)).toMatch(/^gone must be less than/);
  });
});

describe('operandText', () => {
  it('describes aggregates', () => {
    expect(operandText({ ref: 's.g', aggregate: 'sum', child: 'q' })).toBe('the sum of s.g.q');
    expect(operandText({ ref: 's.g', aggregate: 'any', child: 'q' })).toBe('any row of s.g.q');
    expect(operandText({ value: 3 })).toBe('3');
  });
});
