// QP's answers to the open QA questions, December 23: thickness and street
// width limits, the OmPP die thickness flag, glass lids and wafer material.
import { describe, expect, it } from 'vitest';
import { glassLidsOf } from '@/lib/flows/glassLids';
import type { Build, BuildType } from '@/lib/flows/types';
import { answer, buildSection, filledBuild, filledOrder, modules, submit, um, withModule } from './qpSheets/sheetFixtures';

const mil = (value: number) => um(value, 'mil');

describe('wafer prep limits', () => {
  const waferPrepErrors = (values: Record<string, unknown>) => {
    const order = filledOrder(null, true);
    return submit({ ...order, waferPrep: answer(order.waferPrep!, {
      'dicing.x_index': um(2000), 'dicing.y_index': um(2000), 'dicing.street_width': um(80), ...values,
    }) }).errors.waferPrep;
  };
  const thickness = (initial: unknown, final: unknown) => waferPrepErrors({
    'backgrind.backgrind': 'yes', 'backgrind.initial_thickness': initial, 'backgrind.final_thickness': final,
  });

  it('blocks a final thickness above the initial thickness, across units', () => {
    expect(thickness(mil(7), um(200))).toEqual({
      'backgrind.final_thickness': 'Final thickness cannot be more than the initial thickness.',
    });
  });

  it('accepts a final thickness equal to or below the initial thickness', () => {
    expect(thickness(mil(31), mil(7))).toBeUndefined();
    expect(thickness(mil(7), mil(7))).toBeUndefined();
  });

  it('does not compare thicknesses when no backgrind is needed', () => {
    expect(waferPrepErrors({
      'backgrind.backgrind': 'no', 'backgrind.initial_thickness': mil(7), 'backgrind.final_thickness': mil(31),
    })).toBeUndefined();
  });

  it.each(['x', 'y'])('blocks a street as wide as the %s index', (axis) => {
    expect(waferPrepErrors({ [`dicing.${axis}_index`]: um(80) })).toEqual({
      'dicing.street_width': `Street width must be less than the ${axis.toUpperCase()} index.`,
    });
  });
});

describe('OmPP die thickness', () => {
  const omppFlags = (build: Build, waferPrep?: Record<string, unknown>) => {
    const order = filledOrder(build, waferPrep !== undefined);
    const result = submit(waferPrep ? { ...order, waferPrep: answer(order.waferPrep!, {
      'dicing.x_index': um(2000), 'dicing.y_index': um(2000), 'dicing.street_width': um(80), ...waferPrep,
    }) } : order);
    expect(result.errors).toEqual({});
    return result.warnings.filter((w) => w.ruleId.startsWith('ompp_die_thickness'));
  };
  const clientDie = (thickness: unknown, pkg: Record<string, unknown>, type: BuildType = 'standard') =>
    withModule(withModule(filledBuild(type, 'waffle_pack'), 'dieInfo', { 'die.die_thickness': thickness }), 'package', pkg);
  const customerOmpp = { 'package.provider': 'customer', 'package.decapsulation': 'no', 'package.package_type': 'ompp' };

  it('sends a customer with thick die to back grinding and flags the sheet for QP', () => {
    expect(omppFlags(clientDie(mil(13), { 'package.provider': 'qp' }))).toEqual([expect.objectContaining({
      section: buildSection('package'), key: 'package.provider', severity: 'review',
      message: expect.stringMatching(/12 mil.*need to be thinned/),
      action: { kind: 'addService', service: 'waferPrep', label: 'Add back grinding' },
    })]);
  });

  it('covers an OmPP package the customer provides', () => {
    expect(omppFlags(clientDie(mil(13), customerOmpp)).map((w) => w.key)).toEqual(['package.package_type']);
  });

  it.each([
    ['12 mil die', clientDie(mil(12), { 'package.provider': 'qp' })],
    ['a customer ceramic package', clientDie(mil(13), { ...customerOmpp, 'package.package_type': 'ceramic' })],
    ['an overmold package', clientDie(mil(13), { 'package.provider': 'qp' }, 'overmold')],
  ])('does not flag %s', (_, build) => {
    expect(omppFlags(build)).toEqual([]);
  });

  const waferPrepBuild = (thickness?: unknown) => withModule(
    withModule(filledBuild('standard', 'wafer_prep'), 'dieInfo', { 'die.die_thickness': thickness }),
    'package', { 'package.provider': 'qp' },
  );

  it('points to the final thickness when the die are ground too thick', () => {
    expect(omppFlags(waferPrepBuild(), {
      'backgrind.backgrind': 'yes', 'backgrind.initial_thickness': mil(31), 'backgrind.final_thickness': mil(14),
    }).map((w) => w.action)).toEqual([
      { kind: 'goTo', section: 'waferPrep', field: 'final_thickness', label: 'Change the final thickness' },
    ]);
  });

  it('points to the backgrind question when thick wafer prep die are not ground', () => {
    expect(omppFlags(waferPrepBuild(mil(20)), {
      'backgrind.backgrind': 'no', 'backgrind.initial_thickness': undefined, 'backgrind.final_thickness': undefined,
    }).map((w) => w.action)).toEqual([
      { kind: 'goTo', section: 'waferPrep', field: 'backgrind', label: 'Add back grinding' },
    ]);
  });
});

const GLASS = { config_quantity: 50, method: 'lid', lid: 'glass', seal: 'epoxy' };
const CERAMIC = { ...GLASS, lid: 'ceramic' };
const CUSTOMER_GLASS = { ...GLASS, lid: 'customer', customer_lid_glass: 'yes' };

describe('glassLidsOf', () => {
  const lids = (configurations: unknown) => glassLidsOf({ sealing: { sealing: { configurations } } });

  it.each([
    ['none', [CERAMIC]],
    ['none', [{ ...CUSTOMER_GLASS, customer_lid_glass: 'no' }]],
    ['none', [{ ...GLASS, method: 'encapsulate' }]],
    ['none', [{ ...CUSTOMER_GLASS, lid: 'ceramic' }]],
    ['none', []],
    ['none', undefined],
    ['some', [GLASS, CERAMIC]],
    ['all', [GLASS, CUSTOMER_GLASS]],
    ['all', [GLASS, {}]],
  ])('is %s for %j', (expected, configurations) => {
    expect(lids(configurations)).toBe(expected);
  });

  it('is none for a build without a sealing section', () => {
    expect(glassLidsOf({})).toBe('none');
  });
});

describe('marking with glass lids', () => {
  const submitWithLids = (configurations: unknown[], marking: Record<string, unknown> = {}) => {
    const sealed = withModule(filledBuild('standard', 'waffle_pack'), 'sealing', { 'sealing.configurations': configurations });
    return submit(filledOrder(withModule(sealed, 'marking', { 'marking.marking_type': 'laser', ...marking })));
  };
  const markingOf = (result: ReturnType<typeof submit>) => result.data?.builds[0].modules.marking.marking;

  it.each([['QP', GLASS], ['customer', CUSTOMER_GLASS]])('keeps only the scribe and outside label for %s glass lids', (_, row) => {
    const result = submitWithLids([row], { 'marking.glass_lid_identification': ['scribe', 'outside_label'] });
    expect(result.errors).toEqual({});
    expect(markingOf(result)).toEqual({ glass_lid_identification: ['scribe', 'outside_label'] });
  });

  it('offers normal marking and no glass question without glass lids', () => {
    const marking = markingOf(submitWithLids([CERAMIC]));
    expect(marking).toMatchObject({ marking_type: 'laser' });
    expect(marking).not.toHaveProperty('glass_lid_identification');
  });

  it('offers both when only some lids are glass', () => {
    expect(markingOf(submitWithLids([GLASS, CERAMIC]))).toMatchObject({
      marking_type: 'laser', glass_lid_identification: ['scribe'],
    });
  });

  it('asks whether a customer supplied lid is glass', () => {
    const { customer_lid_glass: _, ...unanswered } = CUSTOMER_GLASS;
    expect(submitWithLids([unanswered]).errors[buildSection('sealing')]).toHaveProperty(
      ['sealing.configurations[0].customer_lid_glass'],
    );
  });
});

it('names the wafer field technology/material and keeps it free text', () => {
  const field = modules['wafer-prep'].steps[0].fields.find((f) => f.id === 'wafer_material');
  expect(field).toMatchObject({ type: 'text', label: 'Wafer technology/material' });
});
