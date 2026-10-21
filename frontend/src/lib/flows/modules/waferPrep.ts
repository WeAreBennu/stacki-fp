// Wafer prep (board: Wafer Prep): wafer, IDs, features and backgrind here;
// dicing, pick and place and return in waferPrepDicing.ts.
import type { ModuleSeed } from '../types';
import { checks, count, group, length, opt, optional, radio, text, upload, when, yesNo } from './fields';
import { waferPrepDicingSteps } from './waferPrepDicing';

const round = when('wafer.wafer_shape', 'round');
const square = when('wafer.wafer_shape', 'square');

export const waferPrep: ModuleSeed = {
  slug: 'wafer-prep',
  name: 'Wafer prep',
  description:
    'Backgrind, dicing and pick and place. Left out for now: final thinner than initial, street width and chipping limit checks, die size and thickness carried into assembly, carriers added to the materials list (rules layer and lookup data).',
  steps: [
    {
      id: 'wafer',
      title: 'Wafer',
      fields: [
        text('project_name', 'Project name'),
        text('wafer_material', 'Wafer material'),
        radio('wafer_shape', 'Wafer shape', [opt('round', 'Round'), opt('square', 'Square')]),
        length('diameter', 'Diameter', { showIf: round }),
        yesNo('is_300mm', '300 mm wafer?', { showIf: round }),
        radio('processing', 'Processing', [opt('three_quarter', '3/4'), opt('half', '1/2'), opt('quarter', '1/4')], {
          showIf: when('wafer.is_300mm', 'yes'),
        }),
        length('wafer_length', 'Length', { showIf: square }),
        length('wafer_width', 'Width', { showIf: square }),
        radio('quantity_type', 'Quantity is counted in', [
          opt('whole', 'Whole wafers'), opt('half', 'Halves'), opt('quarter', 'Quarters'),
          opt('reticles', 'Reticles'), opt('die', 'Die'),
        ]),
        count('wafer_quantity', 'Quantity'),
      ],
    },
    {
      id: 'ids',
      title: 'Wafer IDs',
      fields: [
        yesNo('ids_known', 'Wafer IDs known yet?'),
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
      ],
    },
    {
      id: 'backgrind',
      title: 'Backgrind',
      fields: [
        yesNo('backgrind', 'Backgrind needed?'),
        length('initial_thickness', 'Initial thickness', { showIf: when('backgrind.backgrind', 'yes') }),
        length('final_thickness', 'Final thickness', { showIf: when('backgrind.backgrind', 'yes') }),
        yesNo('backside_material', 'Material on the backside?', { showIf: when('backgrind.backgrind', 'yes') }),
        text('backside_description', 'Describe the backside material and its thickness', {
          showIf: when('backgrind.backside_material', 'yes'),
        }),
      ],
    },
    ...waferPrepDicingSteps,
  ],
};
