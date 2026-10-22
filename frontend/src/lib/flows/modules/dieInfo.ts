// Die info, shared by every build type (board: Die info module). Die that
// come from wafer prep skip what wafer prep already asked; the flow tells
// this module through build.meta.dieFrom, so there is no "Die from wafer prep?" here.
import type { ModuleSeed } from '../types';
import { checks, count, group, length, opt, optional, text, traceability, when, yesNo } from './fields';

const fromClient = when('build.meta.dieFrom', 'client');

export const dieInfo: ModuleSeed = {
  slug: 'die-info',
  name: 'Die info',
  description:
    'Die size, pad opening and condition. Bond pad metal is asked in wire bond. Left out for now: values prefilled from wafer prep, the over 11 mil die thickness prompt, quantities adding up to the build quantity, the traceability note required for Other (prefill and rules layer).',
  steps: [
    {
      id: 'die',
      title: 'Die',
      fields: [
        length('die_length', 'Die length', { showIf: fromClient }),
        length('die_width', 'Die width', { showIf: fromClient }),
        length('die_thickness', 'Die thickness', { showIf: fromClient }),
        length('pad_opening', 'Pad opening'),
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
        ...traceability('condition'),
      ],
    },
  ],
};
