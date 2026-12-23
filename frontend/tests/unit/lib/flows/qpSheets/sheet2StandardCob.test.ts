// QP sheet 2 (FM013 standard assembly, chip on board, pages 4-6): die in
// waffle packs, plastic lid with a taped seal. QP highlighted the photo and
// first article answers, partial shipments, wire type and size, the shipping
// method, account number and ship-to address as missing.
import { describe, it, expect } from 'vitest';
import { answer, buildSection, filledBuild, filledOrder, submit, um, withModule } from './sheetFixtures';

const lidRow = { config_quantity: 25, method: 'lid', lid: 'plastic', seal: 'taped' };

function sheet2(provider: 'qp' | 'customer', blanks: Record<string, unknown> = {}) {
  let build = filledBuild('standard', 'waffle_pack');
  build = withModule(build, 'dieInfo', {
    'die.die_length': um(2000), 'die.die_width': um(1360), 'die.die_thickness': um(310), 'die.pad_opening': um(80),
  });
  build = withModule(build, 'package', {
    'package.provider': provider, 'package.pad_length': um(3000), 'package.pad_width': um(2000),
    'package.package_height': um(500), 'package.decapsulation': 'no', 'package.package_type': 'other',
    'package.package_type_other': 'Chip on Board', 'package.die_per_package': 1, 'package.wire_count': 50,
    'package.package_quantity': 25,
    ...Object.fromEntries(Object.entries(blanks).filter(([k]) => k.startsWith('approvals.'))),
  });
  build = withModule(build, 'wireBond', {
    'bonding.bond_pad_metal': 'Aluminum', 'bonding.die_attach': 'epoxy_84_3',
    ...Object.fromEntries(Object.entries(blanks).filter(([k]) => k.startsWith('bonding.'))),
  });
  build = withModule(build, 'sealing', { 'sealing.configurations': [lidRow] });
  const order = filledOrder(build);
  return {
    ...order,
    start: answer(order.start, Object.fromEntries(Object.entries(blanks).filter(([k]) => k.startsWith('delivery.')))),
    ending: answer(order.ending, Object.fromEntries(Object.entries(blanks).filter(([k]) => k.startsWith('shipping.')))),
  };
}

describe('QP sheet 2: standard chip on board with blanks', () => {
  it('blocks submit on exactly the answers QP highlighted', () => {
    const result = submit(sheet2('customer', {
      'approvals.photo_before_bonding': undefined, 'approvals.photo_before_sealing': undefined,
      'approvals.first_article': undefined, 'delivery.partial_shipments': undefined,
      'bonding.wire_type': undefined, 'bonding.wire_size': undefined, 'shipping.shipping_method': undefined,
    }));
    expect(result.errors).toEqual({
      start: { 'delivery.partial_shipments': expect.any(String) },
      [buildSection('package')]: {
        'approvals.photo_before_bonding': expect.any(String),
        'approvals.photo_before_sealing': expect.any(String),
        'approvals.first_article': expect.any(String),
      },
      [buildSection('wireBond')]: { 'bonding.wire_type': expect.any(String), 'bonding.wire_size': expect.any(String) },
      ending: { 'shipping.shipping_method': expect.any(String) },
    });
  });

  it('asks the ship-to address once a carrier is chosen while keeping account number optional', () => {
    const result = submit(sheet2('customer', {
      'shipping.shipping_method': 'fedex', 'shipping.account_number': undefined,
      'shipping.multiple_addresses': 'no', 'shipping.ship_street': undefined,
    }));
    expect(result.errors).toEqual({
      ending: { 'shipping.ship_street': expect.any(String) },
    });
  });

  it('submits as written once the highlighted answers are given', () => {
    expect(submit(sheet2('customer')).valid).toBe(true);
  });

  it('flags the QP package and lid on these 310 um die for QP review (both take at most 12 mil / 305 um), without blocking', () => {
    const result = submit(sheet2('qp'));
    expect(result.valid).toBe(true);
    // Review flags only: the filled order's generic shipping split warns too.
    expect(result.warnings.filter((w) => w.severity === 'review')).toEqual([expect.objectContaining({
      section: buildSection('package'), key: 'package.provider', severity: 'review',
    }), expect.objectContaining({
      section: buildSection('sealing'), key: 'sealing.configurations[0].lid', severity: 'review',
      message: 'With a QP lid the die can be at most 12 mil (305 µm) thick.',
    })]);
  });
});
