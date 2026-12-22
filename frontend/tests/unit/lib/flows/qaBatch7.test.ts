// QP Build Sheet QA board, December 17 batch: question and validation changes.
import { describe, expect, it } from 'vitest';
import { BUILD_SHEET_MODULES } from '@/lib/flows/modules';
import { emptyAnswers } from '@/lib/flows/answers';
import { addBuild, buildDisplayName } from '@/lib/flows/builds';
import { flowAnswersSchema, flowDraftSchema } from '@/lib/flows/flowAnswersSchema';
import { groupPages } from '@/lib/flows/pages';
import { pageSteps, validatePageEntryErrors } from '@/lib/flows/pageSteps';
import { resolveFlow } from '@/lib/flows/resolveFlow';
import { BUILD_SHEET_FLOW } from '@/lib/flows/buildSheet';
import { evaluateConditions } from '@/lib/forms/conditionalLogic';
import { evaluateStepRules } from '@/lib/forms/rules';
import { validateStepFields } from '@/lib/forms/stepValidation';
import { updateFormSchemaInput } from '@/lib/forms/validation';
import type { FormField } from '@/lib/forms/types';
import type { DieArrival } from '@/lib/flows/types';
import { answer, buildSection, filledBuild, filledOrder, modules, submit, withModule } from './qpSheets/sheetFixtures';

const stepOf = (slug: string, stepId: string) => modules[slug].steps.find((s) => s.id === stepId)!;
const fieldOf = (slug: string, stepId: string, fieldId: string): FormField =>
  stepOf(slug, stepId).fields.find((f) => f.id === fieldId)!;
const childOf = (group: FormField, id: string): FormField => group.children!.find((c) => c.id === id)!;

describe('overmold lead finish', () => {
  it('does not offer solder plating', () => {
    const values = fieldOf('overmold-package', 'package', 'lead_finish').options!.map((o) => o.value);
    expect(values).toEqual(['ni_au', 'none', 'tin_non_magnetic', 'tin_over_nickel']);
  });
});

describe('package lead pitch and body size', () => {
  it.each(['standard', 'overmold'] as const)('are not flagged when left blank on a %s build', (type) => {
    const build = withModule(filledBuild(type, 'waffle_pack'), 'package', {
      'package.provider': 'qp',
      'package.lead_pitch': undefined, 'package.body_length': undefined, 'package.body_width': undefined,
    });
    expect(submit(filledOrder(build)).errors[buildSection('package')]).toBeUndefined();
  });
});

describe('count fields', () => {
  const quantity: FormField = {
    id: 'q', type: 'number', label: 'Quantity', validation: { required: true, min: 1, integer: true },
  };
  const errorFor = (value: unknown) => validateStepFields([quantity], { q: value }).errors.q;

  it('reject a fraction and accept a whole number', () => {
    expect(errorFor(2.5)).toBe('Quantity must be a whole number');
    expect(errorFor(2)).toBeUndefined();
  });

  it('still report the minimum for values below it', () => {
    expect(errorFor(0.5)).toBe('Quantity must be at least 1');
  });

  it.each([
    ['wafer-prep', 'wafer', 'wafer_quantity'],
    ['wafer-prep', 'picking', 'pick_count_waffle_gel'],
    ['wafer-prep', 'picking', 'pick_count_assembly'],
    ['standard-package', 'package', 'die_per_package'],
    ['standard-package', 'package', 'package_quantity'],
    ['bga-package', 'package', 'die_per_package'],
  ])('%s %s.%s takes whole numbers', (slug, stepId, fieldId) => {
    expect(fieldOf(slug, stepId, fieldId).validation).toMatchObject({ integer: true, min: 1 });
  });

  it('flags a fractional sealing quantity in its row', () => {
    const build = withModule(filledBuild('standard', 'waffle_pack'), 'sealing', {
      'sealing.configurations': [{ config_quantity: 1.5, method: 'lid', lid: 'ceramic', seal: 'epoxy' }],
    });
    expect(submit(filledOrder(build)).errors[buildSection('sealing')]).toMatchObject({
      'sealing.configurations[0].config_quantity': 'Quantity must be a whole number',
    });
  });

  it('show the row error while typing, without flagging the blanks of the row', () => {
    const build = withModule(filledBuild('standard', 'waffle_pack'), 'sealing', {
      'sealing.configurations': [{ config_quantity: 3 }, {}, { config_quantity: 1.5 }],
    });
    const order = filledOrder(build);
    const pages = groupPages(resolveFlow(BUILD_SHEET_FLOW, modules, order));
    const errors = pages.map((page) => validatePageEntryErrors(pageSteps(page, order, 'form')));
    expect(Object.assign({}, ...errors)).toEqual({
      [`${buildSection('sealing')}/sealing`]: {
        'configurations[2].config_quantity': 'Quantity must be a whole number',
      },
    });
  });

  it('leaves measurements typed as plain numbers free to be fractional', () => {
    expect(fieldOf('standard-sealing', 'leads', 'lead_length').validation?.integer).toBeUndefined();
    expect(fieldOf('bga-flip-chip', 'flip_chip', 'max_temperature').validation?.integer).toBeUndefined();
  });

  it('keep the whole number rule when a module is saved in the builder', () => {
    const { name, description, steps } = BUILD_SHEET_MODULES.find((m) => m.slug === 'furnished-materials')!;
    const parsed = updateFormSchemaInput.parse({ name, description, steps });
    const list = parsed.steps!.flatMap((s) => s.fields).find((f) => f.id === 'materials_list') as FormField;
    expect(childOf(list, 'item_quantity').validation?.integer).toBe(true);
  });
});

describe('select die from', () => {
  const wireBondErrors = (arrival: DieArrival) => {
    const build = withModule(filledBuild('standard', arrival), 'wireBond', { 'bonding.select_die_from': undefined });
    return submit(filledOrder(build, arrival === 'wafer_prep')).errors[buildSection('wireBond')];
  };

  it.each(['waffle_pack', 'gel_pak', 'tape'] as const)('is not asked for die arriving in %s', (arrival) => {
    expect(wireBondErrors(arrival)).toBeUndefined();
  });

  it('is asked for die from wafer prep', () => {
    expect(wireBondErrors('wafer_prep')).toHaveProperty(['bonding.select_die_from']);
  });
});

describe('sealing "Describe Other"', () => {
  const shows = (field: FormField, row: Record<string, unknown>) =>
    evaluateConditions(field.showIf, { formData: { row }, currentStep: 0 });

  it.each([
    [{ method: 'encapsulate', encapsulation: 'other' }, true],
    [{ method: 'lid', lid: 'other' }, true],
    [{ method: 'encapsulate', encapsulation: 'glob_top' }, false],
    [{ method: 'lid', lid: 'ceramic', encapsulation: 'other' }, false],
    [{}, false],
  ])('standard row %o shows it: %s', (row, expected) => {
    const describeOther = childOf(fieldOf('standard-sealing', 'sealing', 'configurations'), 'other_description');
    expect(shows(describeOther, row)).toBe(expected);
  });

  it.each([['other', true], ['glob_top', false]])('BGA method %s shows it: %s', (method, expected) => {
    const describeOther = childOf(fieldOf('bga-sealing', 'sealing', 'seals'), 'seal_other');
    expect(shows(describeOther, { seal_method: method })).toBe(expected);
  });
});

describe('frame and ring return', () => {
  const pickingErrors = (values: Record<string, unknown>) => {
    const order = filledOrder(null, true);
    return submit({ ...order, waferPrep: answer(order.waferPrep!, values) }).errors.waferPrep;
  };

  it('is asked whenever dicing is needed, whatever the die carrier', () => {
    expect(pickingErrors({
      'dicing.dicing': 'yes', 'picking.die_carrier': ['waffle_pack'], 'picking.frame_and_ring': undefined,
    })).toHaveProperty(['picking.frame_and_ring']);
  });

  it('is not asked without dicing', () => {
    expect(pickingErrors({ 'dicing.dicing': 'no', 'picking.frame_and_ring': undefined })).toBeUndefined();
  });
});

describe('delivery speed charges', () => {
  const delivery = stepOf('shared-start', 'delivery');
  const messages = (speed: string | undefined) =>
    evaluateStepRules(delivery, { formData: { delivery: { delivery_speed: speed } }, currentStep: 0 });

  it.each(['expedite', 'premium'])('warns about extra charges for %s', (speed) => {
    expect(messages(speed)).toEqual([expect.objectContaining({
      severity: 'warning', key: 'delivery_speed', message: 'Additional charges will apply for this selection.',
    })]);
  });

  it.each(['standard', undefined])('says nothing for %s', (speed) => {
    expect(messages(speed)).toEqual([]);
  });
});

describe('shipping addresses', () => {
  const order = filledOrder(null, true);
  const endingErrors = (values: Record<string, unknown>) =>
    submit({ ...order, ending: answer(order.ending, values) }).errors.ending;

  it('asks a single ship-to address in separate parts', () => {
    expect(endingErrors({
      'shipping.shipping_method': 'fedex', 'shipping.multiple_addresses': 'no',
      'shipping.ship_street': undefined, 'shipping.ship_city': undefined,
      'shipping.ship_state': undefined, 'shipping.ship_postal_code': undefined, 'shipping.ship_country': undefined,
    })).toEqual({
      'shipping.ship_street': expect.any(String), 'shipping.ship_city': expect.any(String),
      'shipping.ship_state': expect.any(String), 'shipping.ship_postal_code': expect.any(String),
    });
  });

  it('asks each split address in separate parts', () => {
    const ids = fieldOf('shared-ending', 'shipping', 'ship_splits').children!.map((c) => c.id);
    expect(ids.slice(0, 5)).toEqual(['split_street', 'split_city', 'split_state', 'split_postal_code', 'split_country']);
  });

  it('asks the excess materials address in separate parts', () => {
    expect(endingErrors({
      'shipping.shipping_method': 'fedex', 'shipping.excess_elsewhere': 'yes', 'shipping.excess_city': undefined,
    })).toEqual({ 'shipping.excess_city': expect.any(String) });
  });
});

describe('build names', () => {
  const unnamed = addBuild(addBuild(emptyAnswers(), 'standard'), 'standard');

  it('start blank so the customer enters one', () => {
    expect(unnamed.builds.map((b) => b.name)).toEqual(['', '']);
  });

  it('may be blank in a draft but not in a submitted order', () => {
    expect(flowDraftSchema.safeParse(unnamed).success).toBe(true);
    expect(flowAnswersSchema.safeParse(unnamed).success).toBe(false);
  });

  it('must still differ from each other in a draft once entered', () => {
    const same = { ...unnamed, builds: unnamed.builds.map((b) => ({ ...b, name: 'A' })) };
    expect(flowDraftSchema.safeParse(same).success).toBe(false);
  });

  it('fall back to the type and number wherever a blank one is shown', () => {
    expect(unnamed.builds.map((b) => buildDisplayName(unnamed.builds, b))).toEqual([
      'Standard assembly build 1', 'Standard assembly build 2',
    ]);
    const shown = resolveFlow(BUILD_SHEET_FLOW, modules, unnamed).flatMap((s) => (s.build ? [s.build.name] : []));
    expect(new Set(shown)).toEqual(new Set(['Standard assembly build 1', 'Standard assembly build 2']));
  });

  it('are shown as entered once there is one', () => {
    const named = { ...unnamed.builds[0], name: 'Sensor A' };
    expect(buildDisplayName([named], named)).toBe('Sensor A');
  });
});
