import { describe, it, expect } from 'vitest';
import { evaluateStepRules, ruleErrors } from '@/lib/forms/rules';
import type { FieldRule } from '@/lib/forms/ruleTypes';
import type { EvaluationContext, FormField, FormStep } from '@/lib/forms/types';

const um = (value: unknown, unit = 'um') => ({ value, unit });

const step = (rules: FieldRule[], fields: FormField[]): FormStep => ({ id: 's', title: 'S', fields, rules });
const field = (id: string, extra: Partial<FormField> = {}): FormField => ({ id, type: 'unit', label: id, ...extra });
const ctx = (data: Record<string, unknown>, scope?: EvaluationContext['scope']): EvaluationContext => ({
  formData: { s: data }, currentStep: 0, scope,
});

const atLeast45: FieldRule = {
  id: 'street', field: 'street', operator: 'gte', right: { value: 45, unit: 'um' }, severity: 'error',
  message: 'Street width must be at least 45 um',
};

describe('evaluateStepRules', () => {
  it('returns nothing for a step without rules', () => {
    expect(evaluateStepRules({ id: 's', title: 'S', fields: [] }, ctx({}))).toEqual([]);
  });

  it('compares the anchor field with a unit constant after unit conversion', () => {
    const s = step([atLeast45], [field('street')]);
    expect(evaluateStepRules(s, ctx({ street: um(40) }))).toEqual([
      { ruleId: 'street', key: 'street', severity: 'error', message: 'Street width must be at least 45 um' },
    ]);
    expect(evaluateStepRules(s, ctx({ street: um(0.05, 'mm') }))).toEqual([]);
    expect(evaluateStepRules(s, ctx({ street: um(1.7, 'mil') }))).toEqual([
      expect.objectContaining({ ruleId: 'street' }),
    ]);
  });

  it('skips a rule while an operand has no answer', () => {
    const s = step([atLeast45], [field('street')]);
    expect(evaluateStepRules(s, ctx({}))).toEqual([]);
    expect(evaluateStepRules(s, ctx({ street: um('') }))).toEqual([]);
  });

  it('skips a rule on a hidden or unknown anchor field', () => {
    const hidden = field('street', { showIf: [{ field: 's.diced', operator: 'eq', value: 'yes' }] });
    expect(evaluateStepRules(step([atLeast45], [hidden]), ctx({ street: um(1) }))).toEqual([]);
    expect(evaluateStepRules(step([atLeast45], []), ctx({ street: um(1) }))).toEqual([]);
  });

  it('checks only when `when` holds', () => {
    const rule = { ...atLeast45, when: [{ field: 's.diced', operator: 'eq' as const, value: 'yes' }] };
    const s = step([rule], [field('street')]);
    expect(evaluateStepRules(s, ctx({ street: um(1), diced: 'no' }))).toEqual([]);
    expect(evaluateStepRules(s, ctx({ street: um(1), diced: 'yes' }))).toHaveLength(1);
  });

  it('compares with another field, also in another section of the build', () => {
    const rule: FieldRule = {
      id: 'thin', field: 'thickness', operator: 'lt', right: { ref: 'build.package.package.package_height' },
      severity: 'warning', message: 'Too thick', action: { kind: 'addService', service: 'waferPrep', label: 'Add back grinding' },
    };
    const scope = {
      start: {}, furnished: {}, waferPrep: null,
      build: { meta: { type: 'standard', name: 'A', dieArrival: null, dieFrom: 'client', glassLids: 'none' }, modules: { package: { package: { package_height: um(10, 'mil') } } } },
    } as EvaluationContext['scope'];
    const s = step([rule], [field('thickness')]);
    expect(evaluateStepRules(s, ctx({ thickness: um(300) }, scope))).toEqual([
      { ruleId: 'thin', key: 'thickness', severity: 'warning', message: 'Too thick', action: rule.action },
    ]);
    expect(evaluateStepRules(s, ctx({ thickness: um(200) }, scope))).toEqual([]);
  });

  it('uses an explicit left operand', () => {
    const rule: FieldRule = {
      id: 'swap', field: 'final', left: { ref: 's.final' }, operator: 'lt', right: { ref: 's.index' },
      severity: 'warning', message: 'Swapped?',
    };
    const s = step([rule], [field('final'), field('index')]);
    expect(evaluateStepRules(s, ctx({ final: um(5), index: um(4) }))).toHaveLength(1);
  });

  describe('row rules', () => {
    const seal: FormField = {
      id: 'configs', type: 'group', label: 'Configs',
      children: [
        { id: 'lid', type: 'select', label: 'Lid' },
        { id: 'seal', type: 'select', label: 'Seal', showIf: [{ field: 'row.lid', operator: 'neq', value: 'none' }] },
      ],
    };
    const combo: FieldRule = {
      id: 'combo', field: 'configs.lid', operator: 'eq', right: { value: 'combo' },
      when: [{ field: 'row.seal', operator: 'eq', value: 'solder' }], severity: 'error', message: 'Solder needs a combo lid',
    };

    it('checks every filled row and keys errors by row', () => {
      const rows = [{ lid: 'ceramic', seal: 'solder' }, {}, { lid: 'combo', seal: 'solder' }, { lid: 'glass', seal: 'solder' }];
      expect(evaluateStepRules(step([combo], [seal]), ctx({ configs: rows })).map((r) => r.key)).toEqual([
        'configs[0].lid', 'configs[3].lid',
      ]);
    });

    it('skips rows where the child is hidden, and a group with no rows', () => {
      const onSeal = { ...combo, field: 'configs.seal', operator: 'eq' as const, right: { value: 'x' }, when: undefined };
      expect(evaluateStepRules(step([onSeal], [seal]), ctx({ configs: [{ lid: 'none', seal: 'y' }] }))).toEqual([]);
      expect(evaluateStepRules(step([combo], [seal]), ctx({}))).toEqual([]);
    });

    it('checks rows when the child is not declared on the group', () => {
      const loose = { ...combo, field: 'configs.extra', when: undefined, right: { value: 'a' } };
      expect(evaluateStepRules(step([loose], [seal]), ctx({ configs: [{ extra: 'b' }] }))).toHaveLength(1);
    });
  });
});

describe('ruleErrors', () => {
  it('keeps errors only, first message per key', () => {
    expect(
      ruleErrors([
        { ruleId: 'a', key: 'x', severity: 'warning', message: 'warn' },
        { ruleId: 'b', key: 'x', severity: 'error', message: 'first' },
        { ruleId: 'c', key: 'x', severity: 'error', message: 'second' },
      ]),
    ).toEqual({ x: 'first' });
  });
});
