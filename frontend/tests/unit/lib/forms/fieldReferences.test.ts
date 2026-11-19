import { describe, it, expect } from 'vitest';
import { brokenReferences, describeReferences, referencesIn, stepUsages, usagesOf } from '@/lib/forms/fieldReferences';
import { BUILD_SHEET_MODULES } from '@/lib/flows/modules';
import type { FormStep } from '@/lib/forms/types';

const steps: FormStep[] = [
  {
    id: 'die',
    title: 'Die',
    fields: [
      { id: 'pad', type: 'number', label: 'Pad opening' },
      { id: 'thickness', type: 'number', label: 'Thickness', showIf: [{ field: 'die.pad', operator: 'gt', value: 0 }] },
      { id: 'qty', type: 'number', label: 'Quantity' },
      {
        id: 'lots', type: 'group', label: 'Lots', validation: { sumOf: { child: 'n', equalsField: 'qty' } },
        children: [{ id: 'n', type: 'number', label: 'Count', showIf: [{ field: 'row.n', operator: 'gt', value: 0 }] }],
      },
    ],
  },
  {
    id: 'bond',
    title: 'Bonding',
    showIf: { logic: 'AND', rules: [{ field: 'die.thickness', operator: 'gt', value: 0 }] },
    rules: [{ id: 'r1', field: 'wire', operator: 'lt', right: { ref: 'die.pad' }, severity: 'review', message: 'Wire fits the pad' }],
    fields: [
      { id: 'wire', type: 'number', label: 'Wire' },
      { id: 'area', type: 'number', label: 'Area', calculate: { formula: 'die.pad * die.pad', dependencies: ['die.pad'] } },
      { id: 'copy', type: 'number', label: 'Copy', linkedTo: { ref: 'die.qty', source: 'Die', when: [{ field: 'die.lots', aggregate: { kind: 'anyRow', child: 'n' }, operator: 'gt', value: 0 }] } },
      { id: 'bad', type: 'number', label: 'Bad', calculate: { formula: '((', dependencies: [] } },
    ],
  },
];

describe('referencesIn', () => {
  it('collects conditions, calculations, links, rules and sum checks', () => {
    const kinds = new Set(referencesIn(steps).map((r) => r.kind));
    expect(kinds).toEqual(new Set(['condition', 'calculation', 'link', 'rule', 'sum']));
  });
});

describe('usagesOf', () => {
  it('lists what reads a field', () => {
    expect(usagesOf(steps, 'die', 'pad').map((r) => `${r.kind}: ${r.by}`)).toEqual([
      'condition: Field "Thickness"',
      'rule: Rule "Wire fits the pad"',
      'calculation: Field "Area"',
    ]);
  });

  it('counts a group condition and a sum check, and leaves out the field itself and row refs', () => {
    expect(usagesOf(steps, 'die', 'lots').map((r) => r.by)).toEqual(['Field "Copy"']);
    expect(usagesOf(steps, 'die', 'qty').map((r) => `${r.kind}: ${r.by}`)).toEqual(['sum: Field "Lots"', 'link: Field "Copy"']);
    expect(usagesOf(steps, 'bond', 'copy')).toEqual([]);
  });

  it('counts a rule as using its anchor field', () => {
    expect(usagesOf(steps, 'bond', 'wire').map((r) => r.by)).toEqual(['Rule "Wire fits the pad"']);
  });
});

describe('stepUsages', () => {
  it('lists references into a step from outside it', () => {
    expect(stepUsages(steps, steps[0]).map((r) => r.by)).toContain('Step "Bonding"');
    expect(stepUsages(steps, steps[1])).toEqual([]);
  });
});

describe('brokenReferences', () => {
  it('finds references to fields and steps that do not exist', () => {
    const withoutPad: FormStep[] = [{ ...steps[0], fields: steps[0].fields.slice(1) }, steps[1]];
    const broken = brokenReferences(withoutPad);
    expect(broken.map((r) => r.ref)).toContain('die.pad');
    expect(describeReferences(broken.slice(0, 1))).toBe('Field "Thickness" (condition) reads die.pad');
    expect(brokenReferences([{ id: 's', title: 'S', fields: [{ id: 'a', type: 'text', label: 'A', showIf: [{ field: 'gone.x', operator: 'eq', value: 1 }] }] }]).length).toBe(1);
  });

  it('finds none in a consistent form, and ignores cross-section and row refs', () => {
    expect(brokenReferences(steps)).toEqual([]);
    const cross: FormStep[] = [{ id: 's', title: 'S', fields: [{ id: 'a', type: 'text', label: 'A', showIf: [{ field: 'start.contact.name', operator: 'eq', value: 1 }] }] }];
    expect(brokenReferences(cross)).toEqual([]);
  });

  it('finds none in any build sheet module', () => {
    for (const seed of BUILD_SHEET_MODULES) expect([seed.slug, brokenReferences(seed.steps)]).toEqual([seed.slug, []]);
  });
});

describe('option conditions (#117)', () => {
  it('count as using the field they read, and break when it goes', () => {
    const wire: FormStep[] = [
      { id: 'die', title: 'Die', fields: [{ id: 'pad', type: 'number', label: 'Pad' }] },
      { id: 'bond', title: 'Bond', fields: [{
        id: 'wire', type: 'select', label: 'Wire size',
        options: [{ label: '1.0 mil', value: '1_0', showIf: [{ field: 'die.pad', operator: 'gt', value: 50 }] }, { label: '0.7 mil', value: '0_7' }],
      }] },
    ];
    expect(usagesOf(wire, 'die', 'pad').map((r) => r.by)).toEqual(['Option "1.0 mil" of field "Wire size"']);
    expect(brokenReferences([wire[1]]).map((r) => r.ref)).toEqual(['die.pad']);
  });
});
