// Die info, shared by every build type (board: Die info module). Die that
// come from wafer prep skip what wafer prep already asked; the flow tells
// this module through build.meta.dieFrom, so there is no "Die from wafer prep?" here.
// Die size and thickness are linked fields (#120): for wafer prep die they show
// the wafer prep answers, read-only, and are asked only when wafer prep has none.
import type { FieldLink } from '../../forms/types';
import type { ModuleSeed } from '../types';
import { anyOf, checks, count, group, length, opt, optional, text, traceability, upload, when, yesNo } from './fields';

const fromClient = when('build.meta.dieFrom', 'client');
// Wafer prep asks about traceability with pick and place, so only when dicing.
const notAskedInWaferPrep = anyOf(fromClient, when('waferPrep.dicing.dicing', 'no'));
const fromWaferPrep = (ref: string, unit?: string): FieldLink => ({
  ref, source: 'Back grinding and dicing', when: when('build.meta.dieFrom', 'wafer_prep'), ...(unit ? { unit } : {}),
});

export const dieInfo: ModuleSeed = {
  slug: 'die-info',
  name: 'Die info',
  description:
    'Die size, pad opening and condition. Bond pad metal is asked in wire bond. Left out for now: the over 11 mil die thickness prompt, quantities adding up to the build quantity (prefill and rules layer).',
  steps: [
    {
      id: 'die',
      title: 'Die',
      fields: [
        length('die_length', 'Die length', { linkedTo: fromWaferPrep('waferPrep.dicing.die_size_x', 'um') }),
        length('die_width', 'Die width', { linkedTo: fromWaferPrep('waferPrep.dicing.die_size_y', 'um') }),
        length('die_thickness', 'Die thickness', { linkedTo: fromWaferPrep('waferPrep.backgrind.final_thickness') }),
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
        upload('air_bridge_drawing', 'Die drawing showing air bridge location', {
          showIf: when('condition.die_features', 'air_bridge', 'contains'),
        }),
      ],
    },
    {
      id: 'traceability',
      title: 'Die traceability',
      showIf: notAskedInWaferPrep,
      fields: traceability('traceability'),
    },
  ],
};
