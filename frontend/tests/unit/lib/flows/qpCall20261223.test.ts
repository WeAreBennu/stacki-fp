// Decisions from the call with QP on 2026-12-23: frame and ring is no longer a
// choice, traceability is asked wherever wafer prep did not ask it, and
// "Portion to process" only applies to wafers.
import { describe, expect, it } from 'vitest';
import { BUILD_SHEET_MODULES } from '@/lib/flows/modules';
import type { BuildType, DieArrival, FlowAnswers } from '@/lib/flows/types';
import type { FormField } from '@/lib/forms/types';
import { answer, buildSection, filledBuild, filledOrder, submit, withModule } from './qpSheets/sheetFixtures';

const fieldsOf = (slug: string, stepId: string): FormField[] =>
  BUILD_SHEET_MODULES.find((m) => m.slug === slug)?.steps.find((s) => s.id === stepId)?.fields ?? [];

const waferOrder = (values: Record<string, unknown>): FlowAnswers => {
  const order = filledOrder(null, true);
  return { ...order, waferPrep: answer(order.waferPrep!, values) };
};

describe('frame and ring', () => {
  it('is stated as the default, with no choice, cost or jelly jar text', () => {
    const picking = fieldsOf('wafer-prep', 'picking');
    const ids = picking.map((f) => f.id);
    expect(ids).not.toContain('frame_and_ring');
    expect(ids).not.toContain('remnant_packaging');
    expect(picking.find((f) => f.id === 'frame_and_ring_notice')).toEqual({
      id: 'frame_and_ring_notice',
      type: 'info',
      label: 'Return of diced wafers',
      helpText: 'Our default process is to return diced wafers on a frame and ring.',
    });
  });

  it('needs no answer to submit a dicing order', () => {
    expect(submit(waferOrder({ 'dicing.dicing': 'yes' })).errors).toEqual({});
  });
});

describe('portion to process', () => {
  const storedPortion = (quantityType: string) =>
    submit(waferOrder({ 'wafer.quantity_type': quantityType, 'wafer.processing': 'half' })).data?.waferPrep?.wafer.processing;

  it('comes after how the quantity is counted', () => {
    const ids = fieldsOf('wafer-prep', 'wafer').map((f) => f.id);
    expect(ids.indexOf('processing')).toBeGreaterThan(ids.indexOf('quantity_type'));
  });

  it.each(['whole', 'half', 'quarter'])('is asked when the quantity is counted in %s wafers', (type) => {
    expect(storedPortion(type)).toBe('half');
  });

  it.each(['reticles', 'die'])('is not asked when the quantity is counted in %s', (type) => {
    expect(storedPortion(type)).toBeUndefined();
  });
});

describe('die traceability questions', () => {
  it.each([['wafer-prep', 'picking'], ['die-info', 'traceability']])('%s offers one type from a dropdown', (slug, stepId) => {
    const type = fieldsOf(slug, stepId).find((f) => f.id === 'traceability_type');
    expect(type?.type).toBe('select');
    expect(type?.options?.map((o) => o.label)).toEqual(['X,Y', 'Die type', 'Quadrant', 'Other']);
  });

  const pickingErrors = (type: string, note: string | undefined) => submit(waferOrder({
    'dicing.dicing': 'yes', 'picking.traceability': 'yes', 'picking.traceability_type': type, 'picking.traceability_note': note,
  })).errors.waferPrep;

  it('requires a description for Other only', () => {
    expect(pickingErrors('other', undefined)).toHaveProperty(['picking.traceability_note']);
    expect(pickingErrors('other', 'Lot and row')).toBeUndefined();
    expect(pickingErrors('xy', undefined)).toBeUndefined();
  });
});

describe('die traceability on assembly sheets', () => {
  const asksFor = (type: BuildType, arrival: DieArrival, dicing: 'yes' | 'no') => {
    const build = withModule(filledBuild(type, arrival), 'dieInfo', { 'traceability.traceability': undefined });
    const order = filledOrder(build, arrival === 'wafer_prep');
    const waferPrep = order.waferPrep && answer(order.waferPrep, { 'dicing.dicing': dicing });
    const errors = submit({ ...order, waferPrep }).errors[buildSection('dieInfo')] ?? {};
    return 'traceability.traceability' in errors;
  };

  describe.each<BuildType>(['standard', 'overmold', 'bgaFcCob'])('%s', (type) => {
    it('asks when the customer sends the die', () => {
      expect(asksFor(type, 'waffle_pack', 'no')).toBe(true);
    });

    it('asks when wafer prep has no dicing, so never asked', () => {
      expect(asksFor(type, 'wafer_prep', 'no')).toBe(true);
    });

    it('does not ask again when wafer prep already asked', () => {
      expect(asksFor(type, 'wafer_prep', 'yes')).toBe(false);
    });
  });
});
