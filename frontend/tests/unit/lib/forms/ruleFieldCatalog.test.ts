import { describe, it, expect } from 'vitest';
import { buildRuleFieldCatalog, findRuleField } from '@/lib/forms/ruleFieldCatalog';
import type { FormStep } from '@/lib/forms/types';

const step1: FormStep = {
  id: 'package',
  title: 'Package',
  fields: [
    {
      id: 'package_height',
      type: 'unit',
      label: 'Package height',
      units: [
        { value: 'um', label: 'um' },
        { value: 'mm', label: 'mm' },
      ],
    },
    { id: 'note', type: 'info', label: 'Info note' },
    { id: 'rows', type: 'group', label: 'Rows', children: [{ id: 'qty', type: 'number', label: 'Qty' }] },
  ],
};

const step2: FormStep = {
  id: 'summary',
  title: 'Summary',
  fields: [{ id: 'count', type: 'number', label: 'Count' }],
};

describe('buildRuleFieldCatalog', () => {
  it('includes current form scalar fields with localStep flag and omits info/group', () => {
    const catalog = buildRuleFieldCatalog(step1, [step1, step2]);
    const localHeight = findRuleField(catalog, 'package.package_height');
    expect(localHeight).toEqual({
      ref: 'package.package_height',
      label: 'This form / Package / Package height',
      type: 'unit',
      units: ['um', 'mm'],
      localFieldId: 'package_height',
    });

    const otherStepCount = findRuleField(catalog, 'summary.count');
    expect(otherStepCount).toEqual({
      ref: 'summary.count',
      label: 'This form / Summary / Count',
      type: 'number',
    });

    expect(findRuleField(catalog, 'package.note')).toBeUndefined();
    expect(findRuleField(catalog, 'package.rows')).toBeUndefined();
  });

  it('includes cross-sheet module fields with scoped flow prefixes and no duplicates', () => {
    const catalog = buildRuleFieldCatalog(step1, [step1]);
    const refs = catalog.map((item) => item.ref);
    expect(new Set(refs).size).toBe(refs.length);

    expect(findRuleField(catalog, 'waferPrep.backgrind.final_thickness')).toMatchObject({
      type: 'unit',
    });
    expect(findRuleField(catalog, 'build.dieInfo.die.die_thickness')).toMatchObject({
      type: 'unit',
    });
    expect(findRuleField(catalog, 'start.delivery.delivery_speed')).toBeDefined();
  });

  it('skips flow entries whose module is not in the provided list', () => {
    const catalog = buildRuleFieldCatalog(step1, [step1], []);
    expect(catalog.map((item) => item.ref)).toEqual(['package.package_height']);
  });
});
