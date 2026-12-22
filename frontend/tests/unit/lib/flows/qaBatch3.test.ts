import { describe, expect, it } from 'vitest';
import { BUILD_SHEET_MODULES } from '@/lib/flows/modules';
import { computeCalculatedField } from '@/lib/forms/calculatedField';
import type { FormField } from '@/lib/forms/types';
import { answer, filledBuild, filledOrder, submit, splitAddress } from './qpSheets/sheetFixtures';

const moduleBySlug = new Map(BUILD_SHEET_MODULES.map((m) => [m.slug, m]));

function fieldOf(slug: string, stepId: string, fieldId: string): FormField {
  const step = moduleBySlug.get(slug)?.steps.find((s) => s.id === stepId);
  const field = step?.fields.find((f) => f.id === fieldId);
  if (!field) throw new Error(`Missing field ${slug}/${stepId}.${fieldId}`);
  return field;
}

describe('QA Batch 3: wafer prep, shipping, and assembly form logic', () => {
  it('#276 replaces Pick and place with two multi-select options and per-option die quantities', () => {
    const pick = fieldOf('wafer-prep', 'picking', 'pick_place');
    expect(pick.type).toBe('checkbox');
    expect(pick.multiple).toBe(true);
    expect(pick.validation?.required).toBe(false);
    expect(pick.options?.map((o) => o.label)).toEqual([
      'Pick and place into waffle or gel paks needed?',
      'Pick and place for assembly only?',
    ]);

    const waffleQty = fieldOf('wafer-prep', 'picking', 'pick_count_waffle_gel');
    const assemblyQty = fieldOf('wafer-prep', 'picking', 'pick_count_assembly');
    expect(waffleQty.type).toBe('number');
    expect(assemblyQty.type).toBe('number');

    const base = filledOrder(filledBuild('standard', 'wafer_prep'), true);
    const noneSelected = {
      ...base,
      waferPrep: answer(base.waferPrep!, {
        'picking.pick_place': [],
        'picking.pick_count_waffle_gel': undefined,
        'picking.pick_count_assembly': undefined,
      }),
    };
    expect(submit(noneSelected).errors).toEqual({});

    const bothMissing = {
      ...base,
      waferPrep: answer(base.waferPrep!, {
        'picking.pick_place': ['waffle_or_gel_pak', 'assembly_only'],
        'picking.pick_count_waffle_gel': undefined,
        'picking.pick_count_assembly': undefined,
      }),
    };
    expect(submit(bothMissing).errors.waferPrep).toEqual({
      'picking.pick_count_waffle_gel': expect.any(String),
      'picking.pick_count_assembly': expect.any(String),
    });

    const bothFilled = {
      ...base,
      waferPrep: answer(base.waferPrep!, {
        'picking.pick_place': ['waffle_or_gel_pak', 'assembly_only'],
        'picking.pick_count_waffle_gel': 50,
        'picking.pick_count_assembly': 100,
      }),
    };
    expect(submit(bothFilled).errors).toEqual({});
  });

  it('#271 prompts which shipping address receives excess materials when shipping to multiple addresses and excess_elsewhere is No', () => {
    const base = filledOrder(filledBuild('standard', 'waffle_pack'));

    const multiNoMissing = {
      ...base,
      ending: answer(base.ending, {
        'shipping.multiple_addresses': 'yes',
        'shipping.ship_splits': [
          { ...splitAddress('Site A'), split_quantity: 50, split_carrier: 'fedex', split_account_number: '111' },
          { ...splitAddress('Site B'), split_quantity: 50, split_carrier: 'fedex', split_account_number: '111' },
        ],
        'shipping.excess_elsewhere': 'no',
        'shipping.excess_which_address': undefined,
      }),
    };
    expect(submit(multiNoMissing).errors.ending).toEqual({
      'shipping.excess_which_address': expect.any(String),
    });

    const multiNoFilled = {
      ...base,
      ending: answer(multiNoMissing.ending, {
        'shipping.excess_which_address': 'Site A',
      }),
    };
    expect(submit(multiNoFilled).errors).toEqual({});

    const singleNo = {
      ...base,
      ending: answer(base.ending, {
        'shipping.multiple_addresses': 'no',
        'shipping.excess_elsewhere': 'no',
        'shipping.excess_which_address': undefined,
      }),
    };
    expect(submit(singleNo).errors).toEqual({});
  });

  it('#287 calculates total die required from die per package and quantity to be built on all assembly sheets', () => {
    for (const slug of ['standard-package', 'overmold-package', 'bga-package']) {
      const total = fieldOf(slug, 'package', 'total_die_required');
      expect(total.type).toBe('number');
      expect(total.calculate).toBeDefined();

      const computed = computeCalculatedField(total, {
        formData: { package: { die_per_package: 4, package_quantity: 25 } },
        currentStep: 0,
      });
      expect(computed).toBe(100);
    }
  });

  it('#267 adds FM013 die attach descriptions, generic names, backside film note, and DAF option', () => {
    const decap = fieldOf('wire-bond', 'bonding', 'die_attach_decap');
    const standard = fieldOf('wire-bond', 'bonding', 'die_attach');

    expect(decap.helpText).toContain('*STANDARD MATERIAL. OTHER OPTIONS MAY INCREASE COST/LEADTIME.');
    expect(standard.helpText).toContain('*STANDARD MATERIAL. OTHER OPTIONS MAY INCREASE COST/LEADTIME.');
    expect(standard.helpText).toMatch(/special backside films/i);

    const standardLabels = (standard.options ?? []).map((o) => o.label);
    expect(standardLabels.some((l) => /QMI 529HT/i.test(l) && /conductive/i.test(l))).toBe(true);
    expect(standardLabels.some((l) => /84-3/i.test(l) && /non-conductive/i.test(l))).toBe(true);
    expect(standardLabels.some((l) => /Atrox 800HTS/i.test(l) && /Sintered Ag/i.test(l))).toBe(true);
    expect(standardLabels.some((l) => /Atrox 800HT2V/i.test(l) && /metallized backside/i.test(l))).toBe(true);
    expect(standard.options?.some((o) => o.value === 'daf' && /DAF/i.test(o.label))).toBe(true);

    const decapLabels = (decap.options ?? []).map((o) => o.label);
    expect(decapLabels.some((l) => /QMI 529HT/i.test(l) && /conductive/i.test(l))).toBe(true);
    expect(decapLabels.some((l) => /84-3/i.test(l) && /non-conductive/i.test(l))).toBe(true);
  });
});
