import { describe, expect, it } from 'vitest';
import { BUILD_SHEET_MODULES } from '@/lib/flows/modules';
import { availableOptions } from '@/lib/forms/optionVisibility';
import type { FormField } from '@/lib/forms/types';
import { answer, buildSection, filledBuild, filledOrder, submit, withModule } from './qpSheets/sheetFixtures';

const moduleBySlug = new Map(BUILD_SHEET_MODULES.map((m) => [m.slug, m]));

function fieldOf(slug: string, stepId: string, fieldId: string): FormField {
  const step = moduleBySlug.get(slug)?.steps.find((s) => s.id === stepId);
  const field = step?.fields.find((f) => f.id === fieldId);
  if (!field) throw new Error(`Missing field ${slug}/${stepId}.${fieldId}`);
  return field;
}

describe('Feedback Group 1: copy, labels, and disclaimers', () => {
  it('#273 notes that Portion to process defaults to whole wafer', () => {
    const field = fieldOf('wafer-prep', 'wafer', 'processing');
    expect(field.helpText).toMatch(/whole wafer/i);
  });

  it('#277 includes Frame and ring cost default and carcass shipping text', () => {
    const field = fieldOf('wafer-prep', 'picking', 'frame_and_ring');
    expect(field.helpText).toMatch(/additional costs/i);
    expect(field.helpText).toMatch(/jelly jar or ESD bag/i);
  });

  it('#284 adds cost and leadtime disclaimer to Serialization', () => {
    const field = fieldOf('marking', 'marking', 'serialization');
    expect(field.helpText).toContain('(MAY INCREASE MARKING COSTS/LEADTIME)');
  });

  it('#281 aligns Sealing / Encapsulation labels with FM013', () => {
    const configs = fieldOf('standard-sealing', 'sealing', 'configurations');
    const encap = configs.children?.find((c) => c.id === 'encapsulation');
    expect(encap?.options?.map((o) => o.label)).toEqual([
      'Glob Top',
      'Remolded/Flattened',
      'Dam & Fill / Frame & Fill',
      'No Encap/open',
      'Gang lidding',
      'Other (May increase turn time and cost)',
    ]);
  });

  it('#265 adds first article delay disclaimer and optional quick-response contact fields', () => {
    const targets = [
      ['standard-package', 'approvals'],
      ['overmold-package', 'approvals'],
      ['bga-package', 'package'],
    ] as const;

    for (const [slug, stepId] of targets) {
      const fa = fieldOf(slug, stepId, 'first_article');
      expect(fa.helpText).toContain('(note: job may be delayed pending approval; ship date may be adjusted)');
      expect(fa.helpText).toMatch(/quick response/i);

      const email = fieldOf(slug, stepId, 'first_article_email');
      const phone = fieldOf(slug, stepId, 'first_article_phone');
      expect(email.validation?.required).toBe(false);
      expect(phone.validation?.required).toBe(false);
    }

    const build = withModule(filledBuild('standard', 'waffle_pack'), 'package', {
      'approvals.first_article': 'yes',
      'approvals.first_article_email': undefined,
      'approvals.first_article_phone': undefined,
    });
    expect(submit(filledOrder(build)).errors[buildSection('package')]).toBeUndefined();
  });
});

describe('Feedback Group 2: option lists and required-flag tweaks', () => {
  it('#275 adds Reticle to What is being diced?', () => {
    const field = fieldOf('wafer-prep', 'dicing', 'dicing_material');
    expect(field.options?.map((o) => o.value)).toContain('reticle');
    expect(field.options?.find((o) => o.value === 'reticle')?.label).toBe('Reticle');
  });

  it('#289 provides None required option in Traceability on all sheets', () => {
    for (const [slug, stepId] of [
      ['wafer-prep', 'picking'],
      ['die-info', 'condition'],
    ] as const) {
      const field = fieldOf(slug, stepId, 'traceability');
      expect(field.options?.some((o) => o.label === 'None required')).toBe(true);
    }
  });

  it('#268 makes Bond pad thickness optional', () => {
    const field = fieldOf('wire-bond', 'bonding', 'bond_pad_thickness');
    expect(field.validation?.required).toBe(false);

    const build = withModule(filledBuild('standard', 'waffle_pack'), 'wireBond', {
      'bonding.bond_pad_thickness': undefined,
    });
    expect(submit(filledOrder(build)).errors[buildSection('wireBond')]).toBeUndefined();
  });

  it('#279 makes customer-provided package dimensions optional', () => {
    for (const slug of ['standard-package', 'overmold-package'] as const) {
      for (const id of ['pad_length', 'pad_width', 'package_height']) {
        expect(fieldOf(slug, 'package', id).validation?.required).toBe(false);
      }
    }

    const build = withModule(filledBuild('standard', 'waffle_pack'), 'package', {
      'package.provider': 'customer',
      'package.pad_length': undefined,
      'package.pad_width': undefined,
      'package.package_height': undefined,
    });
    expect(submit(filledOrder(build)).errors[buildSection('package')]).toBeUndefined();
  });

  it('#269 converts Wire size to Gold and Aluminum pull-down lists', () => {
    const field = fieldOf('wire-bond', 'bonding', 'wire_size');
    expect(field.type).toBe('select');

    const gold = availableOptions(field, { formData: { bonding: { wire_type: 'gold' } }, currentStep: 0 });
    expect(gold.map((o) => o.label)).toEqual([
      'Gold Wire .6 mil (Die Bond Pad Size: >35 microns)',
      'Gold Wire .7 mil (Die Bond Pad Size: >40 microns)',
      'Gold Wire .8 mil (Die Bond Pad Size: >45 microns)',
      'Gold Wire 1.0 mil (Die Bond Pad Size: >50 microns)',
      'Gold Wire 1.2 mil (Die Bond Pad Size: >65 microns)',
      'Gold Wire 1.3 mil (Die Bond Pad Size: >75 microns)',
      'Gold Wire 1.5 mil (Die Bond Pad Size: >80 microns)',
      'Gold Wire 2.0 mil (Die Bond Pad Size: >150 microns)',
      'Not Applicable',
    ]);

    const aluminum = availableOptions(field, { formData: { bonding: { wire_type: 'aluminum' } }, currentStep: 0 });
    expect(aluminum.map((o) => o.label)).toEqual([
      'Aluminum Wire 1 mil (Die Bond Pad Size: >60x80 microns)',
      'Aluminum Wire 1.25 mil',
      'Aluminum Wire 5 mil (Die Bond Pad Size: >381x635 microns)',
      'Aluminum Wire 10 mil (Die Bond Pad Size: >635x1,016 microns)',
      'Aluminum Wire 15 mil (Die Bond Pad Size: >1,016x1,524 microns)',
      'Aluminum Wire 20 mil (Die Bond Pad Size: >1,270x2,032 microns)',
      'Not Applicable',
    ]);
  });
});

describe('Feedback Group 3: conditional visibility and single-field additions', () => {
  it('#261 requires Can other die be sacrificed? only when dicing and MPW are both yes', () => {
    const orderNonMpw = filledOrder(null, true);
    orderNonMpw.waferPrep = answer(orderNonMpw.waferPrep!, {
      'features.multi_project': 'no',
      'dicing.dicing': 'yes',
      'dicing.sacrifice_die': undefined,
    });
    expect(submit(orderNonMpw).errors.waferPrep).toBeUndefined();

    const orderMpw = filledOrder(null, true);
    orderMpw.waferPrep = answer(orderMpw.waferPrep!, {
      'features.multi_project': 'yes',
      'dicing.dicing': 'yes',
      'dicing.sacrifice_die': undefined,
    });
    expect(submit(orderMpw).errors.waferPrep?.['dicing.sacrifice_die']).toEqual(expect.any(String));
  });

  it('#266 hides Select die from when incoming material is die (waffle_pack or gel_pak)', () => {
    for (const arrival of ['waffle_pack', 'gel_pak'] as const) {
      const build = withModule(filledBuild('standard', arrival), 'wireBond', {
        'bonding.select_die_from': undefined,
      });
      expect(submit(filledOrder(build)).errors[buildSection('wireBond')]).toBeUndefined();
    }

    for (const arrival of ['tape', 'wafer_prep'] as const) {
      const build = withModule(filledBuild('standard', arrival), 'wireBond', {
        'bonding.select_die_from': undefined,
      });
      expect(submit(filledOrder(build, arrival === 'wafer_prep')).errors[buildSection('wireBond')]?.['bonding.select_die_from']).toEqual(
        expect.any(String),
      );
    }
  });

  it('#282 hides Lead Trim for OmPP packages', () => {
    let build = withModule(filledBuild('standard', 'waffle_pack'), 'package', {
      'package.provider': 'customer',
      'package.decapsulation': 'no',
      'package.package_type': 'ompp',
    });
    build = withModule(build, 'sealing', { 'leads.lead_trim': undefined });
    expect(submit(filledOrder(build)).errors[buildSection('sealing')]).toBeUndefined();

    let ceramicBuild = withModule(filledBuild('standard', 'waffle_pack'), 'package', {
      'package.provider': 'customer',
      'package.decapsulation': 'no',
      'package.package_type': 'ceramic',
    });
    ceramicBuild = withModule(ceramicBuild, 'sealing', { 'leads.lead_trim': undefined });
    expect(submit(filledOrder(ceramicBuild)).errors[buildSection('sealing')]?.['leads.lead_trim']).toEqual(
      expect.any(String),
    );
  });

  it('#270 hides Account number for Courier/Label/Pickup and allows labels on multiple addresses', () => {
    for (const method of ['courier', 'customer_label', 'pickup'] as const) {
      const order = filledOrder(filledBuild('standard', 'waffle_pack'));
      order.ending = answer(order.ending, {
        'shipping.shipping_method': method,
        'shipping.account_number': undefined,
      });
      expect(submit(order).errors.ending).toBeUndefined();
    }

    const multiOrder = filledOrder(filledBuild('standard', 'waffle_pack'));
    multiOrder.ending = answer(multiOrder.ending, {
      'shipping.shipping_method': 'fedex',
      'shipping.multiple_addresses': 'yes',
      'shipping.ship_splits': [
        { split_address: '123 Main St', split_quantity: 50, split_carrier: 'courier' },
        { split_address: '456 Oak Ave', split_quantity: 50, split_carrier: 'customer_label' },
      ],
    });
    expect(submit(multiOrder).errors.ending).toBeUndefined();
  });

  it('#288 requests a die drawing when Air bridge is selected on Wafer Prep and Die Info', () => {
    const wpOrder = filledOrder(null, true);
    wpOrder.waferPrep = answer(wpOrder.waferPrep!, {
      'features.die_features': ['air_bridge'],
      'features.air_bridge_drawing': undefined,
    });
    expect(submit(wpOrder).errors.waferPrep?.['features.air_bridge_drawing']).toEqual(expect.any(String));

    const dieOrder = filledOrder(
      withModule(filledBuild('standard', 'waffle_pack'), 'dieInfo', {
        'condition.die_features': ['air_bridge'],
        'condition.air_bridge_drawing': undefined,
      }),
    );
    expect(submit(dieOrder).errors[buildSection('dieInfo')]?.['condition.air_bridge_drawing']).toEqual(
      expect.any(String),
    );
  });

  it('#290 asks if customer-provided substrates need to be singulated', () => {
    const custBuild = withModule(filledBuild('bgaFcCob', 'waffle_pack'), 'package', {
      'package.package_type': 'bga',
      'package.provider': 'customer',
      'package.substrates_singulated': undefined,
    });
    expect(submit(filledOrder(custBuild)).errors[buildSection('package')]?.['package.substrates_singulated']).toEqual(
      expect.any(String),
    );

    const qpBuild = withModule(filledBuild('bgaFcCob', 'waffle_pack'), 'package', {
      'package.package_type': 'bga',
      'package.provider': 'qp',
      'package.substrates_singulated': undefined,
    });
    expect(submit(filledOrder(qpBuild)).errors[buildSection('package')]).toBeUndefined();
  });

  it('#291 adds an optional request to waive die attach measurements on all assembly sheets', () => {
    const field = fieldOf('wire-bond', 'bonding', 'waive_die_attach_measurements');
    expect(field.validation?.required).toBe(false);

    const build = withModule(filledBuild('standard', 'waffle_pack'), 'wireBond', {
      'bonding.waive_die_attach_measurements': undefined,
    });
    expect(submit(filledOrder(build)).errors[buildSection('wireBond')]).toBeUndefined();
  });
});
