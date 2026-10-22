// Standard (air cavity) assembly package (board: Standard Assembly, from
// "Packages provided by" to "First article approval?").
import type { ModuleSeed } from '../types';
import { opt, radio, text, when, yesNo } from './fields';
import { balling, byCustomer, customerPackageSize, decapsulation, packageDetails, provider } from './packageParts';

export const standardPackage: ModuleSeed = {
  slug: 'standard-package',
  name: 'Package',
  description:
    'Air cavity packages: QP OmPP, customer OCPP, ceramic or OmPP. Left out for now: picking the OmPP package and size from QP\'s list, pad larger than die and die thinner than package checks (lookup data and rules layer).',
  steps: [
    {
      id: 'package',
      title: 'Package',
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
        yesNo('first_article', 'First article approval?'),
      ],
    },
  ],
};
