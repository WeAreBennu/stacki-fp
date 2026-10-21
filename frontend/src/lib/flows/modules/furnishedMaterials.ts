// Customer-furnished materials, listed once per order (board: SHARED START,
// "Sending other materials, like packages or lids?").
import type { ModuleSeed } from '../types';
import { count, group, text, when, yesNo } from './fields';

export const furnishedMaterials: ModuleSeed = {
  slug: 'furnished-materials',
  name: 'Furnished materials',
  description:
    'Materials the customer sends with the order. Left out for now: carriers and lids added to the list automatically from other answers (rules layer).',
  steps: [
    {
      id: 'materials',
      title: 'Furnished materials',
      fields: [
        yesNo('sending_materials', 'Sending other materials, like packages or lids?'),
        group('materials_list', 'Materials', [
          text('item_description', 'Item'),
          count('item_quantity', 'Quantity'),
        ], { showIf: when('materials.sending_materials', 'yes') }),
      ],
    },
  ],
};
