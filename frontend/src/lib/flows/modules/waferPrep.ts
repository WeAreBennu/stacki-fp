// Wafer prep (board: Wafer Prep): wafer, IDs, features and backgrind here;
// dicing, pick and place and return in waferPrepDicing.ts.
import type { ModuleSeed } from '../types';
import { checks, count, group, length, opt, optional, radio, text, upload, when, yesNo } from './fields';
import { waferPrepDicingSteps } from './waferPrepDicing';

export const waferPrep: ModuleSeed = {
  slug: 'wafer-prep',
  name: 'Wafer prep',
  description:
    'Backgrind, dicing and pick and place. Left out for now: chipping limit checks, die size, thickness, bump info and traceability carried into assembly (rules layer, prefill and lookup data).',
  steps: [
    {
      id: 'wafer',
      title: 'Wafer',
      rules: [
        {
          id: 'premium_wafer_arrival',
          field: 'project_name',
          left: { ref: 'start.delivery.delivery_speed' },
          operator: 'neq',
          right: { value: 'premium' },
          severity: 'warning',
          message: 'Premium delivery: wafers must arrive at QP by 8:00 AM PT.',
        },
      ],
      fields: [
        text('project_name', 'Project name'),
        text('wafer_material', 'Wafer technology/material'),
        // Usually given in mm, whatever the order's default unit is.
        length('diameter', 'Diameter', { ownUnit: true }),
        radio('quantity_type', 'Quantity is counted in', [
          opt('whole', 'Whole wafers'), opt('half', 'Halves'), opt('quarter', 'Quarters'),
          opt('reticles', 'Reticles'), opt('die', 'Die'),
        ]),
        count('wafer_quantity', 'Quantity'),
        // QP prices by the portion of a wafer; it does not apply to reticles or die.
        radio('processing', 'Portion to process', [
          opt('whole', 'Whole'), opt('three_quarter', '3/4'), opt('half', '1/2'), opt('quarter', '1/4'),
        ], {
          ...optional,
          helpText: 'Optional. Defaults to whole wafer if left blank.',
          showIf: when('wafer.quantity_type', ['whole', 'half', 'quarter'], 'in'),
        }),
      ],
    },
    {
      id: 'ids',
      title: 'Wafer IDs',
      fields: [
        yesNo('ids_known', 'Wafer IDs known yet?', {
          helpText:
            'If you do not know Wafer IDs yet, select No. You can add them after submission by requesting an edit or asking QP to update this build sheet.',
        }),
        group('wafers', 'Wafers', [text('wafer_id', 'Wafer ID'), text('lot_number', 'Lot number')], {
          showIf: when('ids.ids_known', 'yes'),
          rowToggles: [{ id: 'same_lot', label: 'Same lot number for all wafers', childId: 'lot_number', mode: 'shared' }],
        }),
      ],
    },
    {
      id: 'features',
      title: 'Wafer features',
      fields: [
        yesNo('test_patterns', 'Test patterns or metal in the streets?'),
        yesNo('ink_dots', 'Ink dots on the wafer?'),
        yesNo('bumped', 'Bumped wafers?'),
        text('bump_material', 'Bump material', { showIf: when('features.bumped', 'yes') }),
        length('bump_height', 'Bump height', { showIf: when('features.bumped', 'yes') }),
        yesNo('multi_project', 'Multi-project wafer?'),
        upload('mpw_files', 'Reticle layout, dicing plan, die dimensions and die view', {
          multiple: true,
          showIf: when('features.multi_project', 'yes'),
        }),
        yesNo('passivated', 'Passivated?'),
        yesNo('probed', 'Probed?'),
        checks('die_features', 'Die features', [opt('air_bridge', 'Air bridge'), opt('mems', 'MEMS')], optional),
        upload('air_bridge_drawing', 'Die drawing showing air bridge location', {
          showIf: when('features.die_features', 'air_bridge', 'contains'),
        }),
      ],
    },
    {
      id: 'backgrind',
      title: 'Backgrind',
      rules: [
        {
          id: 'final_thickness_within_initial',
          field: 'final_thickness',
          operator: 'lte',
          right: { ref: 'backgrind.initial_thickness' },
          severity: 'error',
          message: 'Final thickness cannot be more than the initial thickness.',
        },
      ],
      fields: [
        yesNo('backgrind', 'Backgrind needed?'),
        length('initial_thickness', 'Initial thickness', { showIf: when('backgrind.backgrind', 'yes') }),
        length('final_thickness', 'Final thickness', { showIf: when('backgrind.backgrind', 'yes') }),
        yesNo('backside_material', 'Material on the backside?', { showIf: when('backgrind.backgrind', 'yes') }),
        text('backside_description', 'Describe the backside material and its thickness', {
          showIf: when('backgrind.backside_material', 'yes'),
        }),
        // QP only (#230). Staff see it whatever the backgrind answer: the
        // staff editor does not evaluate showIf.
        checks('qp_processing', 'QP processing', [
          opt('laser_groove', 'Laser groove needed'),
          opt('backside_metallization', 'Backside metallization needed'),
        ], { ...optional, internal: true }),
      ],
    },
    ...waferPrepDicingSteps,
  ],
};
