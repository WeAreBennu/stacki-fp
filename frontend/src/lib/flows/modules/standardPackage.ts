// Standard (air cavity) assembly package (board: Standard Assembly, from
// "Packages provided by" to "First article approval?").
import type { ModuleSeed } from '../types';
import { opt, radio, text, when, yesNo } from './fields';
import {
  balling,
  byCustomer,
  customerPackageSize,
  decapsulation,
  firstArticleFields,
  packageDetails,
  provider,
} from './packageParts';
import { omppRules } from './omppRules';
import { customerPackageRules } from './packageRules';

export const standardPackage: ModuleSeed = {
  slug: 'standard-package',
  name: 'Package',
  description:
    'Air cavity packages: QP OmPP, customer OCPP, ceramic or OmPP. Left out for now: picking the OmPP package and size from QP\'s list, the package lookup (lookup data).',
  steps: [
    {
      id: 'package',
      title: 'Package',
      rules: [...customerPackageRules(), ...omppRules()],
      fields: [
        provider(),
        ...customerPackageSize(),
        decapsulation('Requires plastic decapsulation?'),
        radio('package_type', 'Package type', [opt('ceramic', 'Ceramic'), opt('ompp', 'OmPP'), opt('other', 'Other')], {
          showIf: when('package.decapsulation', 'no'),
        }),
        text('package_type_other', 'Describe the package type', { showIf: when('package.package_type', 'other') }),
        text('package_description', 'Package description, e.g. 5x5 QFN', { showIf: byCustomer }),
        ...packageDetails(),
        ...balling(),
      ],
    },
    {
      id: 'approvals',
      title: 'Photos and approval',
      fields: [
        yesNo('photo_before_bonding', 'Photo before bonding?'),
        yesNo('photo_before_sealing', 'Photo before sealing?'),
        ...firstArticleFields('approvals'),
      ],
    },
  ],
};
