// OmPP packages take die up to 12 mil thick. Thicker die may still be
// submitted, but the customer is told they need thinning and QP reviews the
// sheet. QP's own standard packages are all OmPP; a customer's may be.
import type { FieldRule, RuleAction } from '../../forms/ruleTypes';
import type { FieldCondition } from '../../forms/types';
import { MAX_DIE_THICKNESS } from './dieThickness';
import { when } from './fields';

interface OmppPackage { id: string; field: string; when: FieldCondition[] }
interface DieSource { id: string; thickness: string; when: FieldCondition[]; action: RuleAction }

const PACKAGES: OmppPackage[] = [
  { id: 'qp', field: 'provider', when: when('package.provider', 'qp') },
  {
    id: 'customer',
    field: 'package_type',
    when: [...when('package.provider', 'customer'), ...when('package.package_type', 'ompp')],
  },
];

const fromWaferPrep = when('build.meta.dieFrom', 'wafer_prep');

const DIE_SOURCES: DieSource[] = [
  {
    id: 'client',
    thickness: 'build.dieInfo.die.die_thickness',
    when: when('build.meta.dieFrom', 'client'),
    action: { kind: 'addService', service: 'waferPrep', label: 'Add back grinding' },
  },
  {
    id: 'ground',
    thickness: 'waferPrep.backgrind.final_thickness',
    when: [...fromWaferPrep, ...when('waferPrep.backgrind.backgrind', 'yes')],
    action: { kind: 'goTo', section: 'waferPrep', field: 'final_thickness', label: 'Change the final thickness' },
  },
  {
    id: 'not_ground',
    thickness: 'build.dieInfo.die.die_thickness',
    when: [...fromWaferPrep, ...when('waferPrep.backgrind.backgrind', 'no')],
    action: { kind: 'goTo', section: 'waferPrep', field: 'backgrind', label: 'Add back grinding' },
  },
];

const omppRule = (pkg: OmppPackage, die: DieSource): FieldRule => ({
  id: `ompp_die_thickness_${pkg.id}_${die.id}`,
  field: pkg.field,
  left: { ref: die.thickness },
  operator: 'lte',
  right: MAX_DIE_THICKNESS,
  when: [...pkg.when, ...die.when],
  severity: 'review',
  message: 'OmPP packages take die up to 12 mil (305 µm) thick. These die need to be thinned before assembly.',
  action: die.action,
});

export const omppRules = (): FieldRule[] => PACKAGES.flatMap((pkg) => DIE_SOURCES.map((die) => omppRule(pkg, die)));
