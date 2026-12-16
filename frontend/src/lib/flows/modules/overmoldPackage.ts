// Overmold assembly package (board: Overmold Assembly). No decapsulation and
// no sealing step: overmolded packages are closed and the mold is the seal.
import type { ModuleSeed } from '../types';
import { length, opt, radio, text, when, yesNo } from './fields';
import { byCustomer, customerPackageSize, firstArticleFields, packageDetails, provider } from './packageParts';
import { customerPackageRules } from './packageRules';

export const overmoldPackage: ModuleSeed = {
  slug: 'overmold-package',
  name: 'Package',
  description:
    'Overmolded packages. Left out for now: picking the package and size from QP\'s list (QFN, DFN, SOIC), pad, die and wire loop fit checks, the air bridge or MEMS warning, and preselecting Ni/Au (rules layer and default values).',
  steps: [
    {
      id: 'package',
      title: 'Package',
      rules: customerPackageRules(),
      fields: [
        provider(),
        ...customerPackageSize(),
        radio('package_type', 'Package type', [
          opt('qfn', 'QFN'), opt('dfn', 'DFN'), opt('soic', 'SOIC'), opt('other', 'Other'),
        ], { showIf: byCustomer }),
        text('package_type_other', 'Describe the package type', { showIf: when('package.package_type', 'other') }),
        text('package_description', 'Package description'),
        ...packageDetails(),
        radio('body_thickness', 'Package body thickness', [
          opt('0.45', '0.45 mm'), opt('0.70', '0.70 mm'), opt('0.80', '0.80 mm'), opt('0.90', '0.90 mm'), opt('1.37', '1.37 mm'),
          opt('1.45', '1.45 mm'), opt('2.00', '2.00 mm'), opt('other', 'Other'),
        ]),
        length('body_thickness_other', 'Body thickness', {
          helpText: 'Non-standard body thickness may require additional costs and lead time.',
          showIf: when('package.body_thickness', 'other'),
        }),
        radio('lead_finish', 'Lead finish', [
          opt('ni_au', 'QP standard Ni/Au'), opt('none', 'None'), opt('tin_non_magnetic', 'Tin, non-magnetic'),
          opt('tin_over_nickel', 'Tin over nickel'), opt('solder_plating', 'Solder plating'),
        ]),
      ],
    },
    {
      id: 'approvals',
      title: 'Photos and approval',
      fields: [
        yesNo('photo_before_bonding', 'Photo before bonding?'),
        yesNo('photo_before_molding', 'Photo before molding?'),
        ...firstArticleFields('approvals'),
      ],
    },
  ],
};
