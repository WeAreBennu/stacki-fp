// #200: seal quantities add up to the build quantity (QP review), and
// shipping split quantities add up to all builds together (warning).
import { describe, it, expect } from 'vitest';
import { answer, buildSection, filledBuild, filledOrder, submit, withModule, splitAddress } from './qpSheets/sheetFixtures';
import { resolveReference } from '@/lib/flows/scopedRefs';
import { buildScope } from '@/lib/flows/scope';
import { operandValues } from '@/lib/forms/ruleOperands';
import { operandText } from '@/lib/forms/ruleSummary';
import { scopedRefsOf } from '@/lib/flows/flowRefs';
import { BUILD_SHEET_FLOW } from '@/lib/flows/buildSheet';
import { BUILD_SHEET_MODULES } from '@/lib/flows/modules';
import type { Build, FlowAnswers } from '@/lib/flows/types';

const ruleIds = (answers: FlowAnswers) => submit(answers).warnings.map((w) => `${w.ruleId}:${w.severity}`);

const standard = (quantity: number, configs: number[]): Build =>
  withModule(withModule(filledBuild('standard', 'waffle_pack'), 'package', { 'package.package_quantity': quantity }), 'sealing', {
    'sealing.configurations': configs.map((n) => ({ config_quantity: n, method: 'encapsulate', encapsulation: 'glob_top' })),
  });

const shipTo = (order: FlowAnswers, quantities: number[]): FlowAnswers => ({
  ...order,
  ending: answer(order.ending, {
    'shipping.shipping_method': 'fedex',
    'shipping.multiple_addresses': 'yes',
    'shipping.ship_splits': quantities.map((n) => ({ ...splitAddress('A'), split_quantity: n, split_carrier: 'fedex', split_account_number: '1' })),
  }),
});

describe('seal quantities (review)', () => {
  it('flags a standard build whose sealing configurations do not add up, without blocking', () => {
    const result = submit(shipTo(filledOrder(standard(100, [60, 30])), [100]));
    expect(result.valid).toBe(true);
    expect(result.warnings).toEqual([expect.objectContaining({
      section: buildSection('sealing'), key: 'sealing.configurations', ruleId: 'seal_quantity_total', severity: 'review',
      message: 'The sealing quantities should add up to the build quantity on the package page.',
    })]);
  });

  it('passes when they add up', () => {
    expect(ruleIds(shipTo(filledOrder(standard(100, [60, 40])), [100]))).toEqual([]);
  });

  it('checks the BGA seal methods too', () => {
    const bga = withModule(withModule(filledBuild('bgaFcCob', 'waffle_pack'), 'package', {
      'package.package_quantity': 100, 'package.assembly_type': ['wire_bond'],
    }), 'sealing', { 'sealing.seals': [{ seal_method: 'glob_top', seal_quantity: 90 }] });
    expect(ruleIds(shipTo(filledOrder(bga), [100]))).toContain('seal_quantity_total:review');
  });
});

describe('shipping splits (warning)', () => {
  it('warns when the splits do not add up to all builds together', () => {
    const two: FlowAnswers = { ...filledOrder(standard(100, [100])), builds: [standard(100, [100]), { ...standard(50, [50]), id: 'b_qpsheet002', name: 'B' }] };
    expect(ruleIds(shipTo(two, [100, 40]))).toEqual(['ship_split_total:warning']);
    expect(ruleIds(shipTo(two, [100, 50]))).toEqual([]);
  });

  it('skips the check for a wafer prep only order and a single address', () => {
    expect(ruleIds(shipTo(filledOrder(null, true), [7]))).toEqual([]);
    const single = filledOrder(standard(100, [100]));
    expect(ruleIds({ ...single, ending: answer(single.ending, { 'shipping.multiple_addresses': 'no', 'shipping.ship_street': 'A' }) })).toEqual([]);
  });
});

describe('order-wide totals', () => {
  const order = { ...filledOrder(standard(100, [100])), builds: [standard(100, [100]), standard(25, [25])] };

  it('reads every build\'s value outside a build, and nothing inside one', () => {
    const context = { formData: {}, currentStep: 0, scope: buildScope(order) };
    expect(resolveReference('builds.package.package.package_quantity', context)).toEqual([100, 25]);
    const inBuild = { formData: {}, currentStep: 0, scope: buildScope(order, order.builds[0]) };
    expect(resolveReference('builds.package.package.package_quantity', inBuild)).toBeUndefined();
  });

  it('sums the filled values, and is blank without any', () => {
    const total = { ref: 'builds.package.package.package_quantity', aggregate: 'total' } as const;
    expect(operandValues(total, { formData: {}, currentStep: 0, scope: buildScope(order) })).toEqual({ quantifier: 'one', values: [125] });
    expect(operandValues(total, { formData: {}, currentStep: 0 })).toBeNull();
    expect(operandText(total)).toBe('the total over all builds of builds.package.package.package_quantity');
  });

  it('points the flow guard at every build type\'s package quantity', () => {
    const ref = scopedRefsOf(BUILD_SHEET_FLOW, BUILD_SHEET_MODULES).find((r) => r.ref === 'builds.package.package.package_quantity');
    expect(ref?.targets.map((t) => t.module)).toEqual(['standard-package', 'overmold-package', 'bga-package']);
  });
});
