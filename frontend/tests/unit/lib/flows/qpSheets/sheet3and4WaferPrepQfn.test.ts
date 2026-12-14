// QP sheets 3 and 4, one order: FM013 standard assembly of a 64VQFN (pages
// 7-9) and its FM015 backgrind / dicing sheet (pages 10-12). The customer
// sends the wafer and decapped QFNs. QP highlighted die attach (sheet 3) and
// traceability (sheet 4), and wrote "No diagram available" on sheet 3.
import { describe, it, expect } from 'vitest';
import { answer, buildSection, filledBuild, filledOrder, submit, um, withModule } from './sheetFixtures';

const mil = (value: number) => um(value, 'mil');

function order(wireBond: Record<string, unknown>, waferPrep: Record<string, unknown> = {}) {
  let build = filledBuild('standard', 'wafer_prep');
  build = withModule(build, 'dieInfo', { 'die.pad_opening': um(58.005) });
  build = withModule(build, 'package', {
    'package.provider': 'customer', 'package.pad_length': um(4000), 'package.pad_width': um(4000),
    'package.package_height': um(850), 'package.decapsulation': 'no', 'package.package_type': 'other',
    'package.package_type_other': '64VQFN', 'package.package_description': '64 VQFN 8x8x0.85mm',
    'package.pin_count': 64, 'package.lead_pitch': um(0.4, 'mm'), 'package.wire_count': 90,
    'package.package_quantity': 300, 'package.body_length': um(8, 'mm'), 'package.body_width': um(8, 'mm'),
  });
  build = withModule(build, 'wireBond', {
    'bonding.bond_pad_metal': 'AlCu', 'bonding.bond_pad_thickness': um(2.8), 'bonding.select_die_from': 'center',
    'bonding.die_attach': 'qmi_529ht', 'bonding.wire_type': 'gold', 'bonding.wire_size': 'gold_0.8', ...wireBond,
  });
  build = withModule(build, 'sealing', {
    'sealing.configurations': [{ config_quantity: 300, method: 'encapsulate', encapsulation: 'glob_top' }],
  });
  const answers = filledOrder(build, true);
  return {
    ...answers,
    waferPrep: answer(answers.waferPrep!, {
      'backgrind.backgrind': 'yes', 'backgrind.initial_thickness': mil(31), 'backgrind.final_thickness': mil(7),
      'backgrind.backside_material': 'no', 'dicing.dicing': 'yes', 'dicing.dicing_material': 'wafer',
      'dicing.x_index': um(2840.2), 'dicing.y_index': um(2840.2), 'dicing.street_width': um(80),
      'picking.pick_place': 'no', 'picking.traceability': 'yes', 'picking.traceability_type': ['xy'],
      ...waferPrep,
    }),
  };
}

describe('QP sheets 3 and 4: 64VQFN from a backgrind and dicing order', () => {
  it('blocks submit on the blank die attach and the missing bonding diagram', () => {
    const result = submit(order({ 'bonding.die_attach': undefined, 'bonding.bonding_diagram': undefined }));
    expect(result.errors).toEqual({
      [buildSection('wireBond')]: { 'bonding.die_attach': expect.any(String), 'bonding.bonding_diagram': expect.any(String) },
    });
  });

  it('blocks traceability answered yes with nothing described', () => {
    const result = submit(order({}, { 'picking.traceability_type': undefined }));
    expect(result.errors).toEqual({ waferPrep: { 'picking.traceability_type': expect.any(String) } });
  });

  it('computes the paper final die size (2760.2 um) from index and street width', () => {
    const result = submit(order({}));
    expect(result.valid).toBe(true);
    expect(result.data?.waferPrep?.dicing).toMatchObject({ die_size_x: 2760.2, die_size_y: 2760.2 });
  });

  it('stores the wafer prep die size and thickness in die info (#120)', () => {
    const result = submit(order({}));
    expect(result.data?.builds[0].modules.dieInfo.die).toMatchObject({
      die_length: { value: 2760.2, unit: 'um' }, die_width: { value: 2760.2, unit: 'um' }, die_thickness: mil(7),
    });
  });

  it('links to the server die size, not a calculated value the client sent', () => {
    const answers = order({});
    const spoofed = { ...answers, waferPrep: answer(answers.waferPrep!, { 'dicing.die_size_x': 1 }) };
    expect(submit(spoofed).data?.builds[0].modules.dieInfo.die.die_length).toEqual({ value: 2760.2, unit: 'um' });
  });

  it('blocks a street narrower than 45 um', () => {
    const result = submit(order({}, { 'dicing.street_width': um(40) }));
    expect(result.errors).toEqual({ waferPrep: { 'dicing.street_width': 'Street width must be at least 45 µm' } });
  });
});
