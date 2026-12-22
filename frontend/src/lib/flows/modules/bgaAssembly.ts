// BGA build sections opened by the assembly type (board: BGA, Flip Chip, COB):
// flip chip (with the bump questions), SMT, and the seal quantities that follow wire bond.
import type { ModuleSeed } from '../types';
import { sealQuantityRule } from './quantityRules';
import { count, group, length, measure, opt, optional, radio, select, text, upload, when, yesNo } from './fields';

export const bgaFlipChip: ModuleSeed = {
  slug: 'bga-flip-chip',
  name: 'Flip chip',
  description:
    'Flip chip details. Left out for now: checking the method against bump metal, temperature limit and delivery speed (rules layer; QP to say warning or block).',
  steps: [
    {
      id: 'flip_chip',
      title: 'Flip chip',
      fields: [
        // Flip chip implies bumped die, so the bumps are asked here (#250).
        radio('bump_metallurgy', 'Bump metallurgy', [
          opt('leaded', 'Leaded'), opt('lead_free', 'Lead-free'), opt('gold', 'Gold'),
          opt('cu_pillar', 'Cu pillar with SAC tip'), opt('other', 'Other'),
        ]),
        length('bump_diameter', 'Bump diameter'),
        length('bump_height', 'Bump height'),
        upload('orientation_drawing', 'Drawing with bumped die orientation and pin 1'),
        yesNo('underfill', 'Underfill required?'),
        yesNo('temperature_limit', 'Temperature constraints?'),
        measure('max_temperature', 'Maximum temperature (°C)', { showIf: when('flip_chip.temperature_limit', 'yes') }),
        radio('flip_chip_method', 'Flip chip method', [
          opt('thermocompression', 'Thermocompression (280 °C or more, gold bumps)'),
          opt('thermosonic', 'Thermosonic (150 to 180 °C, gold bumps, 4 to 6 weeks)'),
          opt('eutectic', 'Eutectic (solder balls)'),
        ]),
      ],
    },
  ],
};

export const bgaSmt: ModuleSeed = {
  slug: 'bga-smt',
  name: 'SMT',
  description: 'Surface mount components for the build.',
  steps: [
    {
      id: 'smt',
      title: 'SMT',
      fields: [
        radio('components_provider', 'Components provided by', [opt('qp', 'QP'), opt('customer', 'Customer')]),
        upload('bill_of_materials', 'Bill of materials'),
        upload('layout_diagram', 'Layout diagram'),
      ],
    },
  ],
};

const anySeal = (value: string | string[]) => [{
  field: 'sealing.seals',
  aggregate: { kind: 'anyRow' as const, child: 'seal_method' },
  operator: Array.isArray(value) ? 'in' as const : 'eq' as const,
  value,
}];
const framed = anySeal(['frame_and_fill', 'frame_and_lid']);
const overmolded = anySeal('overmolded');

export const bgaSealing: ModuleSeed = {
  slug: 'bga-sealing',
  name: 'Sealing',
  description: 'Seal quantity per method; the quantities should add up to the build quantity (QP review).',
  steps: [
    {
      id: 'sealing',
      title: 'Sealing',
      rules: [sealQuantityRule('seals', 'seal_quantity')],
      fields: [
        group('seals', 'Seal methods', [
          select('seal_method', 'Method', [
            opt('none', 'None'), opt('glob_top', 'Glob top'), opt('frame_and_fill', 'Frame and fill'),
            opt('clear_uv', 'Clear UV'), opt('around_wires', 'Around wires only'), opt('frame_and_lid', 'Frame and lid'),
            opt('remolded', 'Remolded'), opt('overmolded', 'Overmolded'), opt('other', 'Other'),
          ]),
          count('seal_quantity', 'Quantity'),
          text('seal_other', 'Describe "Other"', { ...optional, showIf: when('row.seal_method', 'other') }),
        ]),
        length('frame_od', 'Frame OD', { showIf: framed }),
        length('moldcap_thickness', 'Mold cap thickness', { showIf: overmolded }),
      ],
    },
  ],
};
