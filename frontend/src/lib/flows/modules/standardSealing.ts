// Standard assembly sealing and leads (board: Standard Assembly, from "Add a
// sealing configuration" to the package outline drawing). Each row is either
// encapsulation or a lid plus a seal, so mixed lots fit in one build.
import type { ModuleSeed } from '../types';
import { count, group, opt, optional, radio, select, text, upload, when } from './fields';
import { sealingRules } from './sealingRules';
import { sealQuantityRule } from './quantityRules';

const lid = when('row.method', 'lid');

export const standardSealing: ModuleSeed = {
  slug: 'standard-sealing',
  name: 'Sealing',
  description:
    'Sealing configurations and lead trim. Left out for now: customer lids added to the materials list.',
  steps: [
    {
      id: 'sealing',
      title: 'Sealing',
      rules: [...sealingRules(), sealQuantityRule('configurations', 'config_quantity')],
      fields: [
        group('configurations', 'Sealing configurations', [
          count('config_quantity', 'Quantity'),
          radio('method', 'Encapsulate or lid?', [opt('encapsulate', 'Encapsulate'), opt('lid', 'Lid')]),
          select('encapsulation', 'Encapsulation', [
            opt('glob_top', 'Glob top'), opt('remolded', 'Remolded'), opt('dam_and_fill', 'Dam and fill'),
            opt('open', 'Open'), opt('gang_lidding', 'Gang lidding'), opt('other', 'Other'),
          ], { showIf: when('row.method', 'encapsulate') }),
          select('lid', 'Lid', [
            opt('ceramic', 'Ceramic'), opt('plastic', 'Plastic'), opt('glass', 'Glass'), opt('combo', 'Combo'),
            opt('customer', 'Customer supplied'), opt('other', 'Other'),
          ], { showIf: lid }),
          select('seal', 'Seal', [
            opt('epoxy', 'Epoxy'), opt('epoxy_2_corners', 'Epoxy on 2 corners'),
            opt('epoxy_4_corners', 'Epoxy on 4 corners'), opt('solder', 'Solder'), opt('taped', 'Taped'),
          ], { showIf: lid }),
          text('other_description', 'Describe "Other"', optional),
        ]),
      ],
    },
    {
      id: 'leads',
      title: 'Lead trim',
      fields: [
        radio('lead_trim', 'Lead trim?', [
          opt('no', 'No'), opt('custom', 'Yes, custom length'), opt('standard', 'Yes, let QP determine the length'),
        ]),
        count('lead_length', 'Lead length (mil)', { showIf: when('leads.lead_trim', 'custom') }),
        upload('outline_drawing', 'Package outline drawing', { showIf: when('leads.lead_trim', 'custom') }),
      ],
    },
  ],
};
