// Rules on each standard sealing configuration (#26): a QP lid takes die up
// to 12 mil (305 um) thick, and a solder seal needs a combo lid. Checked per
// row of sealing.configurations.
import type { FieldRule } from '../../forms/ruleTypes';
import type { FieldCondition } from '../../forms/types';
import { MAX_DIE_THICKNESS } from './dieThickness';
import { when } from './fields';

const qpLid: FieldCondition[] = [...when('row.method', 'lid'), ...when('build.package.package.provider', 'qp')];

const lidThickness = (from: 'client' | 'wafer_prep', thickness: string): FieldRule => ({
  id: `lid_die_thickness_${from}`,
  field: 'configurations.lid',
  left: { ref: thickness },
  operator: 'lte',
  right: MAX_DIE_THICKNESS,
  when: [...qpLid, ...when('build.meta.dieFrom', from)],
  severity: 'review',
  message: 'With a QP lid the die can be at most 12 mil (305 µm) thick.',
  action:
    from === 'client'
      ? { kind: 'addService', service: 'waferPrep', label: 'Add back grinding' }
      : { kind: 'goTo', section: 'waferPrep', field: 'final_thickness', label: 'Change the final thickness' },
});

export const sealingRules = (): FieldRule[] => [
  lidThickness('client', 'build.dieInfo.die.die_thickness'),
  lidThickness('wafer_prep', 'waferPrep.backgrind.final_thickness'),
  {
    id: 'solder_seal_combo_lid',
    field: 'configurations.lid',
    operator: 'eq',
    right: { value: 'combo' },
    when: when('row.seal', 'solder'),
    severity: 'review',
    message: 'A solder seal needs a combo lid.',
  },
];
