// BGA, flip chip and COB package (board: BGA, Flip Chip, COB, from
// "Metallization" to "Assembly type, pick any"). The assembly type decides
// which of wire bond, flip chip and SMT the build shows.
import type { ModuleSeed } from '../types';
import { checks, count, length, opt, optional, radio, text, upload, when, yesNo } from './fields';
import { balling, customerPackageSize, decapsulation, provider } from './packageParts';
import { customerPackageRules } from './packageRules';

const bumped = when('die.bumped_die', 'yes');
const bga = when('package.package_type', 'bga');
const other = when('package.package_type', 'other');

export const bgaPackage: ModuleSeed = {
  slug: 'bga-package',
  name: 'Package',
  description:
    'BGA, COB or other package and the assembly types. Left out for now: picking the package and size from QP\'s list, bump info prefilled from wafer prep, lead-free set automatically for Cu pillar, and the pad and die fit checks (prefill and rules layer).',
  steps: [
    {
      id: 'die',
      title: 'Die metallization and bumps',
      fields: [
        text('metallization', 'Metallization', { helpText: 'Not the same as bond pad metal.' }),
        yesNo('bumped_die', 'Bumped die?'),
        radio('bump_metallurgy', 'Bump metallurgy', [
          opt('leaded', 'Leaded'), opt('lead_free', 'Lead-free'), opt('gold', 'Gold'),
          opt('cu_pillar', 'Cu pillar with SAC tip'), opt('other', 'Other'),
        ], { showIf: bumped }),
        length('bump_diameter', 'Bump diameter', { showIf: bumped }),
        length('bump_height', 'Bump height', { showIf: bumped }),
      ],
    },
    {
      id: 'package',
      title: 'Package',
      rules: customerPackageRules(),
      fields: [
        provider(),
        ...customerPackageSize(),
        decapsulation('Requires decapsulation?'),
        radio('package_type', 'Package type', [opt('bga', 'BGA'), opt('cob', 'COB'), opt('other', 'Other')]),
        text('package_type_other', 'Describe the package', { showIf: other }),
        upload('package_drawing', 'Package drawing', { ...optional, showIf: other }),
        text('outline_drawing_number', 'Outline drawing number', { showIf: bga }),
        upload('outline_drawing', 'Outline drawing', { showIf: bga }),
        text('project_name', 'Project name'),
        length('pitch', 'Bump or lead pitch'),
        count('die_per_package', 'Die per package'),
        count('connection_count', 'Bump or wire count'),
        count('package_quantity', 'Quantity'),
        length('package_size', 'Package size'),
        text('package_description', 'Package description'),
        ...balling(),
        yesNo('photos', 'Photos during assembly?'),
        yesNo('first_article', 'First article approval?'),
        checks('assembly_type', 'Assembly type', [
          opt('wire_bond', 'Wire bond'), opt('flip_chip', 'Flip chip'), opt('smt', 'SMT'),
        ], { helpText: 'Pick any. Each one adds its own section to this build.' }),
      ],
    },
  ],
};
