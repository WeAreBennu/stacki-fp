// Wire bond, shared by every build type (board: Wire bond module). The die
// attach choices depend on the package's decapsulation answer, read through
// build.package.package.*; overmold packages never need decapsulation.
import type { ConditionGroup } from '../../forms/types';
import type { ModuleSeed } from '../types';
import { length, longText, opt, optional, radio, select, text, upload, when, yesNo } from './fields';
import { WIRE_SIZE_OPTIONS } from './wireSizeOptions';

const PACKAGE = 'build.package.package';

// BGA COB / PCB and Other boards are never decapsulated (#250). Standard and
// overmold packages also have an "other" package type, so the build type is checked too.
const unDecappedBoard: ConditionGroup = {
  logic: 'AND',
  rules: [...when('build.meta.type', 'bgaFcCob'), ...when(`${PACKAGE}.package_type`, ['cob', 'other'], 'in')],
};

// A decapsulation answer given before a BGA build's package type changed can
// still be in the package step, so a BGA build also needs a BGA / LGA package.
const decapsulated = when(`${PACKAGE}.decapsulation`, 'yes');
const decapsulatedPackage: ConditionGroup = {
  logic: 'OR',
  rules: [
    { logic: 'AND', rules: [...decapsulated, ...when('build.meta.type', 'bgaFcCob', 'neq')] },
    { logic: 'AND', rules: [...decapsulated, ...when(`${PACKAGE}.package_type`, 'bga')] },
  ],
};

export const wireBond: ModuleSeed = {
  slug: 'wire-bond',
  name: 'Wire bond',
  description:
    'Bond pads, bonding diagram, die attach and wire. Left out for now: wire sizes too large for the pad opening greyed out and the Atrox 800HT2V backside check (lookup data and rules layer).',
  steps: [
    {
      id: 'bonding',
      title: 'Wire bond',
      fields: [
        // Bond pad metal lives here, not in die info, so flip-chip-only builds skip it.
        text('bond_pad_metal', 'Bond pad metal'),
        length('bond_pad_thickness', 'Bond pad thickness', optional),
        radio('select_die_from', 'Select die from', [
          opt('center', 'Center of wafer'), opt('wafer_map', 'Wafer map'), opt('reticle_map', 'Reticle map'),
        ], { showIf: when('build.meta.dieArrival', ['wafer_prep', 'tape'], 'in') }),
        upload('wafer_map_file', 'Wafer map', { showIf: when('bonding.select_die_from', 'wafer_map') }),
        upload('reticle_map_file', 'Reticle map', { showIf: when('bonding.select_die_from', 'reticle_map') }),
        upload('bonding_diagram', 'Bonding diagram with pin 1 and die orientation'),
        radio('die_attach_decap', 'Die attach', [
          opt('qmi_529ht', 'QMI 529HT* (conductive epoxy - thermally/electrically conductive)'),
          opt('epoxy_84_3', '84-3* (non-conductive epoxy - electrically/thermally non-conductive)'),
        ], {
          helpText: '*STANDARD MATERIAL. OTHER OPTIONS MAY INCREASE COST/LEADTIME. Decapsulated packages allow these two die attach materials only.',
          showIf: decapsulatedPackage,
        }),
        radio('die_attach', 'Die attach', [
          opt('qmi_529ht', 'QMI 529HT* (conductive epoxy - thermally/electrically conductive)'),
          opt('epoxy_84_3', '84-3* (non-conductive epoxy - electrically/thermally non-conductive)'),
          opt('atrox_800hts', 'Atrox 800HTS (Sintered Ag, highly thermal - additional cost and increased turn time)'),
          opt('atrox_800ht2v', 'Atrox 800HT2V (Sintered Ag, highly thermal, requires metallized backside - additional cost and increased turn time)'),
          opt('daf', 'DAF (Die Attach Film)'),
        ], {
          helpText: '*STANDARD MATERIAL. OTHER OPTIONS MAY INCREASE COST/LEADTIME. Other products may require special backside films.',
          showIf: {
            logic: 'OR',
            rules: [
              ...when(`${PACKAGE}.decapsulation`, 'no'),
              ...when(`${PACKAGE}.provider`, 'qp'),
              ...when('build.meta.type', 'overmold'),
              unDecappedBoard,
            ],
          },
        }),
        yesNo('waive_die_attach_measurements', 'Request die attach measurements to be waived?', optional),
        radio('wire_type', 'Wire type', [opt('gold', 'Gold'), opt('aluminum', 'Aluminum')]),
        select('wire_size', 'Wire size', WIRE_SIZE_OPTIONS),
        longText('special_requests', 'Special requests', optional),
      ],
    },
  ],
};
