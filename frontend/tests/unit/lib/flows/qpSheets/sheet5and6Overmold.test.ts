// QP sheets 5 and 6 (FM183 overmold, pages 13-18). Sheet 5: QFN48 6x6, die in
// waffle packs; QP highlighted die attach. Sheet 6: QFN80 12x12, die "from a
// wafer" with no wafer prep sheet; QP highlighted the marking artwork, the
// shipping method and the account number.
import { describe, it, expect } from 'vitest';
import { answer, BUILD_ID, buildSection, filledBuild, filledOrder, submit, um, withModule } from './sheetFixtures';

function qfn(arrival: 'waffle_pack' | 'wafer_prep', wireBond: Record<string, unknown>, marking: Record<string, unknown> = {}) {
  let build = filledBuild('overmold', arrival);
  build = withModule(build, 'package', {
    'package.provider': 'qp', 'package.package_type': 'qfn', 'package.body_thickness': '0.90', 'package.lead_finish': 'none',
  });
  build = withModule(build, 'wireBond', {
    'bonding.die_attach': 'qmi_529ht', 'bonding.wire_type': 'gold', 'bonding.wire_size': um(0.8, 'mil'), ...wireBond,
  });
  build = withModule(build, 'marking', marking);
  return filledOrder(build);
}

describe('QP sheet 5: overmold QFN48 with a blank die attach', () => {
  it('blocks submit on the die attach only', () => {
    const result = submit(qfn('waffle_pack', { 'bonding.die_attach': undefined }));
    expect(result.errors).toEqual({ [buildSection('wireBond')]: { 'bonding.die_attach': expect.any(String) } });
  });

  it('submits once die attach is chosen', () => {
    expect(submit(qfn('waffle_pack', {})).valid).toBe(true);
  });
});

describe('QP sheet 6: overmold QFN80 with die from a wafer', () => {
  const laser = { 'marking.marking_type': 'laser', 'marking.artwork': undefined };

  it('needs the wafer prep service for die from a wafer', () => {
    const result = submit(qfn('wafer_prep', {}));
    expect(result.errors.services).toEqual({ [`builds.${BUILD_ID}.dieArrival`]: 'Wafer prep is not selected' });
  });

  it('blocks laser marking without artwork, and a blank shipping method', () => {
    const order = qfn('waffle_pack', { 'bonding.wire_size': um(1, 'mil') }, laser);
    const result = submit({ ...order, ending: answer(order.ending, { 'shipping.shipping_method': undefined }) });
    expect(result.errors).toEqual({
      [buildSection('marking')]: { 'marking.artwork': expect.any(String) },
      ending: { 'shipping.shipping_method': expect.any(String) },
    });
  });

  it('blocks FedEx without an account number', () => {
    const order = qfn('waffle_pack', {});
    const ending = answer(order.ending, { 'shipping.shipping_method': 'fedex', 'shipping.account_number': undefined });
    expect(submit({ ...order, ending }).errors).toEqual({ ending: { 'shipping.account_number': expect.any(String) } });
  });
});
