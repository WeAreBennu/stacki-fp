// Wire bond, shared by every build type (board: Wire bond module). The die
// attach choices depend on the package's decapsulation answer, read through
// build.package.package.*; overmold packages never need decapsulation.
import type { ModuleSeed } from '../types';
import { anyOf, longText, opt, optional, radio, text, upload, when, yesNo } from './fields';

const PACKAGE = 'build.package.package';

export const wireBond: ModuleSeed = {
  slug: 'wire-bond',
  name: 'Wire bond',
  description:
    'Bonding diagram, die attach and wire. Left out for now: wire types filtered by pad opening and the Atrox 800HT2V backside check (lookup data and rules layer).',
  steps: [
    {
      id: 'bonding',
      title: 'Wire bond',
      fields: [
        radio('select_die_from', 'Select die from', [
          opt('center', 'Center of wafer'), opt('wafer_map', 'Wafer map'), opt('reticle_map', 'Reticle map'),
        ]),
        upload('wafer_map_file', 'Wafer map', { showIf: when('bonding.select_die_from', 'wafer_map') }),
        upload('reticle_map_file', 'Reticle map', { showIf: when('bonding.select_die_from', 'reticle_map') }),
        upload('bonding_diagram', 'Bonding diagram with pin 1 and die orientation'),
        radio('die_attach_decap', 'Die attach', [opt('qmi_529ht', 'QMI 529HT'), opt('epoxy_84_3', '84-3')], {
          helpText: 'Decapsulated packages allow these two die attach materials only.',
          showIf: when(`${PACKAGE}.decapsulation`, 'yes'),
        }),
        radio('die_attach', 'Die attach', [
          opt('qmi_529ht', 'QMI 529HT'), opt('epoxy_84_3', '84-3'),
          opt('atrox_800hts', 'Atrox 800HTS'), opt('atrox_800ht2v', 'Atrox 800HT2V'),
        ], {
          showIf: anyOf(
            when(`${PACKAGE}.decapsulation`, 'no'),
            when(`${PACKAGE}.provider`, 'qp'),
            when('build.meta.type', 'overmold'),
          ),
        }),
        text('wire_type', 'Wire type'),
        yesNo('multiple_wire_sizes', 'More than one wire size in this build?'),
        longText('special_requests', 'Special requests', optional),
      ],
    },
  ],
};
