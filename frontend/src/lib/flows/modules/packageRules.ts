// Rules on a customer-provided package (#26), shared by the standard,
// overmold and BGA package modules (step "package"). They read die info
// (build.dieInfo.die.*), which only asks die size and thickness for die the
// customer sends; die from wafer prep are checked in sealing and once
// linked fields (#120) carry the wafer prep values into die info.
import type { FieldRule } from '../../forms/ruleTypes';
import { when } from './fields';

const DIE = 'build.dieInfo.die';
const fromClient = when('build.meta.dieFrom', 'client');

const padLargerThanDie = (side: 'length' | 'width'): FieldRule => ({
  id: `pad_larger_than_die_${side}`,
  field: `pad_${side}`,
  operator: 'gt',
  right: { ref: `${DIE}.die_${side}` },
  when: fromClient,
  severity: 'review',
  message: `The die attach pad ${side} must be larger than the die ${side}.`,
});

export const customerPackageRules = (): FieldRule[] => [
  padLargerThanDie('length'),
  padLargerThanDie('width'),
  {
    id: 'die_thinner_than_package',
    field: 'package_height',
    left: { ref: `${DIE}.die_thickness` },
    operator: 'lt',
    right: { ref: 'package.package_height' },
    when: fromClient,
    severity: 'warning',
    message: 'The die are thicker than the package is high. Back grinding can thin them.',
    action: { kind: 'addService', service: 'waferPrep', label: 'Add back grinding' },
  },
];
