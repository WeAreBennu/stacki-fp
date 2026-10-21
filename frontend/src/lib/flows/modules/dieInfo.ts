// Die info, shared by every build type (board: Die info module). Die that
// come from wafer prep skip what wafer prep already asked; the flow tells
// this module through build.meta.dieFrom, so there is no "Die from wafer prep?" here.
import type { ModuleSeed } from '../types';
import { checks, count, group, length, opt, optional, radio, text, when, yesNo } from './fields';

const fromClient = when('build.meta.dieFrom', 'client');

export const dieInfo: ModuleSeed = {
  slug: 'die-info',
  name: 'Die info',
  description:
    'Die size, pads and condition. Left out for now: values prefilled from wafer prep, the die thickness check and quantities adding up to the build quantity (prefill and rules layer).',
  steps: [
    {
      id: 'die',
      title: 'Die',
      fields: [
        length('die_length', 'Die length', { showIf: fromClient }),
        length('die_width', 'Die width', { showIf: fromClient }),
        length('die_thickness', 'Die thickness', { showIf: fromClient }),
        length('pad_opening', 'Pad opening'),
        text('bond_pad_metal', 'Bond pad metal'),
        length('bond_pad_thickness', 'Bond pad thickness'),
      ],
    },
    {
      id: 'ids',
      title: 'Die IDs',
      showIf: fromClient,
      fields: [
        group('die_ids', 'Wafer or die IDs', [
          text('wafer_or_die_id', 'Wafer or die ID'),
          text('lot_number', 'Lot number'),
          count('id_quantity', 'Quantity'),
        ]),
      ],
    },
    {
      id: 'condition',
      title: 'Die condition',
      showIf: fromClient,
      fields: [
        yesNo('passivated', 'Passivated?'),
        yesNo('probed', 'Probed?'),
        checks('die_features', 'Die features', [opt('air_bridge', 'Air bridge'), opt('mems', 'MEMS')], optional),
        yesNo('traceability', 'Maintain die traceability?'),
        radio('traceability_type', 'Traceability type', [
          opt('xy', 'X,Y'), opt('die_type', 'Die type'), opt('quadrant', 'Quadrant'), opt('other', 'Other'),
        ], { showIf: when('condition.traceability', 'yes') }),
        text('traceability_other', 'Describe the traceability', {
          showIf: when('condition.traceability_type', 'other'),
        }),
      ],
    },
  ],
};
