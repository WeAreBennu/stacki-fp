// Wafer prep steps after backgrind: dicing, pick and place, and return
// (board: Wafer Prep, from "Dicing needed?" to the acknowledgement).
import type { FieldRule } from '../../forms/ruleTypes';
import type { FormField, FormStep } from '../../forms/types';
import { checks, count, length, opt, optional, radio, text, traceability, when, yesNo } from './fields';

const diced = when('dicing.dicing', 'yes');

const dieSize = (id: string, label: string, index: string): FormField => ({
  id,
  type: 'number',
  label,
  helpText: 'Index minus street width, in µm.',
  calculate: {
    formula: `dicing.${index} - dicing.street_width`,
    dependencies: [`dicing.${index}`, 'dicing.street_width'],
    unit: 'um',
  },
  showIf: diced,
});

const streetWithinIndex = (axis: 'x' | 'y'): FieldRule => ({
  id: `street_width_within_${axis}_index`,
  field: 'street_width',
  operator: 'lt',
  right: { ref: `dicing.${axis}_index` },
  severity: 'error',
  message: `Street width must be less than the ${axis.toUpperCase()} index.`,
});

export const waferPrepDicingSteps: FormStep[] = [
  {
    id: 'dicing',
    title: 'Dicing',
    rules: [streetWithinIndex('x'), streetWithinIndex('y')],
    fields: [
      yesNo('dicing', 'Dicing needed?'),
      radio('dicing_material', 'What is being diced?', [
        opt('wafer', 'Wafer'), opt('glass', 'Glass'), opt('ceramic', 'Ceramic'), opt('die', 'Die'), opt('reticle', 'Reticle'),
      ], { showIf: diced }),
      length('x_index', 'X index', { showIf: diced }),
      length('y_index', 'Y index', { showIf: diced }),
      length('street_width', 'Street width', {
        showIf: diced,
        validation: { required: true, min: 45, minUnit: 'um', minMessage: 'Street width must be at least 45 µm' },
      }),
      dieSize('die_size_x', 'Final die size X', 'x_index'),
      dieSize('die_size_y', 'Final die size Y', 'y_index'),
      yesNo('sacrifice_die', 'Can other die be sacrificed?', {
        showIf: [...diced, ...when('features.multi_project', 'yes')],
      }),
      yesNo('ring_and_shipper', 'Add a ring and shipper for the return? Extra cost.', {
        showIf: when('dicing.dicing', 'no'),
      }),
    ],
  },
  {
    id: 'picking',
    title: 'Pick and place',
    showIf: diced,
    fields: [
      checks('pick_place', 'Pick and place', [
        opt('waffle_or_gel_pak', 'Pick and place into waffle or gel paks needed?'),
        opt('assembly_only', 'Pick and place for assembly only?'),
      ], optional),
      count('pick_count_waffle_gel', 'Number of die to pick into waffle or gel paks', {
        showIf: when('picking.pick_place', 'waffle_or_gel_pak', 'contains'),
      }),
      count('pick_count_assembly', 'Number of die to pick for assembly', {
        showIf: when('picking.pick_place', 'assembly_only', 'contains'),
      }),
      checks('die_carrier', 'Die carrier', [
        opt('waffle_pack', 'Waffle pack'), opt('gel_pak', 'Gel-Pak'), opt('tape', 'Left on tape'), opt('other', 'Other'),
      ]),
      text('carrier_other', 'Describe the other carrier', { showIf: when('picking.die_carrier', 'other', 'contains') }),
      radio('carrier_supplier', 'Carrier supplied by', [opt('qp', 'QP'), opt('customer', 'Customer')], {
        helpText: 'If you supply the carriers, you can add them to your furnished materials list.',
      }),
      radio('die_inspection', 'Die inspection', [
        opt('none', 'None'), opt('commercial', 'Commercial'), opt('mil_883', 'MIL-STD-883'),
      ]),
      ...traceability('picking'),
      yesNo('frame_and_ring', 'Return diced wafers on frame and ring?', {
        helpText:
          'Default process is to return diced wafers on a frame and ring at additional costs. Is frame and ring required? If no frame and ring required, wafer carcass will be shipped in a jelly jar or ESD bag. QP assumes no responsibility or liability for wafers shipped using this method.',
      }),
      radio('remnant_packaging', 'Wafer remnant ships in', [opt('jelly_jar', 'Jelly jar'), opt('esd_bag', 'ESD bag')], {
        showIf: when('picking.frame_and_ring', 'no'),
      }),
    ],
  },
  {
    id: 'acknowledge',
    title: 'Standard processes',
    fields: [
      checks('standard_processes', 'Standard processes', [
        opt('accepted', 'I acknowledge QP standard processes: UV tape, DI water and surfactant'),
      ]),
    ],
  },
];
