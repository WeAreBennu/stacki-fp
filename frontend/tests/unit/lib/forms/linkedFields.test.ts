import { describe, it, expect } from 'vitest';
import { applyLinks, linkField, linkSection, linkState, linkValue, pendingLinkErrors } from '@/lib/forms/linkedFields';
import { formatValue } from '@/lib/forms/formatValue';
import type { EvaluationContext, FormField, FormStep } from '@/lib/forms/types';

const mil = (value: number) => ({ value, unit: 'mil' });
const scope = (waferPrep: Record<string, Record<string, unknown>> | null, dieFrom = 'wafer_prep') =>
  ({
    start: {}, furnished: {}, waferPrep,
    build: { meta: { type: 'standard', name: 'A', dieArrival: 'wafer_prep', dieFrom, glassLids: 'none' }, modules: {} },
  }) as EvaluationContext['scope'];
const defaultScope = scope({ backgrind: { final_thickness: mil(7) }, dicing: { die_size_x: 2760.2 } });
const ctx = (data: Record<string, unknown>, s = defaultScope): EvaluationContext => ({
  formData: { die: data }, currentStep: 0, scope: s,
});

const when = [{ field: 'build.meta.dieFrom', operator: 'eq' as const, value: 'wafer_prep' }];
const thickness: FormField = {
  id: 'thickness', type: 'unit', label: 'T', linkedTo: { ref: 'waferPrep.backgrind.final_thickness', source: 'Wafer prep', when },
};
const length: FormField = {
  id: 'length', type: 'unit', label: 'L', linkedTo: { ref: 'waferPrep.dicing.die_size_x', source: 'Wafer prep', unit: 'um' },
};
const plain: FormField = { id: 'plain', type: 'number', label: 'P', linkedTo: { ref: 'waferPrep.dicing.die_size_x', source: 'Wafer prep' } };
const unlinked: FormField = { id: 'note', type: 'text', label: 'N' };

describe('linkValue', () => {
  it('reads the source while the link is active, carrying its unit', () => {
    expect(linkValue(thickness, ctx({}))).toEqual(mil(7));
    expect(linkValue(length, ctx({}))).toEqual({ value: 2760.2, unit: 'um' });
    expect(linkValue(plain, ctx({}))).toBe(2760.2);
  });

  it('has no value without a link, when `when` fails, or when the source is blank', () => {
    expect(linkValue(unlinked, ctx({}))).toBeUndefined();
    expect(linkValue(thickness, ctx({}, scope({ backgrind: { final_thickness: mil(7) } }, 'client')))).toBeUndefined();
    expect(linkValue(thickness, ctx({}, scope(null)))).toBeUndefined();
  });
});

describe('linkState', () => {
  it('is linked when nothing or the same amount was entered, pending when it differs', () => {
    expect(linkState(unlinked, 'x', ctx({}))).toEqual({ kind: 'none' });
    expect(linkState(thickness, undefined, ctx({}))).toEqual({ kind: 'linked', value: mil(7) });
    expect(linkState(thickness, { value: 177.8, unit: 'um' }, ctx({}))).toEqual({ kind: 'linked', value: mil(7) });
    expect(linkState(thickness, mil(10), ctx({}))).toEqual({ kind: 'pending', value: mil(7), previous: mil(10) });
    expect(linkState(plain, 2760.2, ctx({}))).toEqual({ kind: 'linked', value: 2760.2 });
    expect(linkState(plain, 5, ctx({}))).toMatchObject({ kind: 'pending' });
  });
});

describe('applyLinks and pendingLinkErrors', () => {
  const step: FormStep = { id: 'die', title: 'Die', fields: [thickness, length, unlinked] };

  it('fills linked fields, and replaces a typed value only once confirmed', () => {
    const context = ctx({ thickness: mil(10), note: 'n' });
    expect(applyLinks(step, context, false)).toEqual({ thickness: mil(10), length: { value: 2760.2, unit: 'um' }, note: 'n' });
    expect(applyLinks(step, context, true)).toMatchObject({ thickness: mil(7) });
    expect(applyLinks(step, { ...context, formData: {} }, false)).toMatchObject({ thickness: mil(7) });
  });

  it('asks to confirm a pending link', () => {
    expect(pendingLinkErrors(step.fields, { thickness: mil(10) }, ctx({}))).toEqual({ thickness: 'Confirm the value from Wafer prep' });
    expect(pendingLinkErrors(step.fields, {}, ctx({}))).toEqual({});
  });
});

describe('linkSection and linkField', () => {
  it('names a fixed source section only', () => {
    expect(linkSection(thickness)).toBe('waferPrep');
    expect(linkSection({ ...thickness, linkedTo: { ref: 'build.dicing.a.b', source: 's' } })).toBeUndefined();
    expect(linkSection(unlinked)).toBeUndefined();
  });

  it('extracts the target field id from a fixed-section link ref', () => {
    expect(linkField(thickness)).toBe('final_thickness');
    expect(linkField(length)).toBe('die_size_x');
    expect(linkField({ ...thickness, linkedTo: { ref: 'waferPrep.onlytwo', source: 's' } })).toBeUndefined();
    expect(linkField(unlinked)).toBeUndefined();
  });
});

describe('formatValue', () => {
  it('formats unit values, lists and plain values', () => {
    expect(formatValue({ value: 5, unit: 'um' })).toBe('5 µm');
    expect(formatValue(mil(7))).toBe('7 mil');
    expect(formatValue(['a', 'b'])).toBe('a, b');
    expect(formatValue(3)).toBe('3');
  });
});
