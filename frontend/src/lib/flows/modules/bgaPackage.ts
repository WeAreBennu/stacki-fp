// BGA, flip chip and COB package (#250). The package type is asked once per
// build and branches: BGA / LGA asks who provides the substrates, COB / PCB
// asks about the board (the customer's, never decapsulated), Other is described.
// Project name and assembly type live in bga-assembly-type; bumps in flip chip.
import type { ModuleSeed } from '../types';
import { count, length, opt, optional, radio, text, upload, when, yesNo } from './fields';
import { firstArticleFields, totalDieRequired } from './packageParts';

const bga = when('package.package_type', 'bga');
const cob = when('package.package_type', 'cob');
const other = when('package.package_type', 'other');
const bgaByCustomer = [...bga, ...when('package.provider', 'customer')];
const balled = [...bga, ...when('package.bga_balling', 'yes')];

export const bgaPackage: ModuleSeed = {
  slug: 'bga-package',
  name: 'Package',
  description:
    'BGA / LGA, COB / PCB or other package. Left out for now: picking the package and size from QP\'s list, bump info prefilled from wafer prep and lead-free set automatically for Cu pillar (prefill and rules layer).',
  steps: [
    {
      id: 'package',
      title: 'Package',
      fields: [
        radio('package_type', 'Package type', [
          opt('bga', 'BGA / LGA'), opt('cob', 'COB / PCB'), opt('other', 'Other'),
        ]),
        text('package_type_other', 'Describe the package', { showIf: other }),
        upload('package_drawing', 'Package drawing', { ...optional, showIf: other }),
        yesNo('backside_components', 'Are there components on the backside of the board?', { showIf: cob }),
        // Field id "provider" stays: wire bond reads build.package.package.provider.
        radio('provider', 'Who provides the substrates?', [opt('qp', 'QP'), opt('customer', 'Customer')], { showIf: bga }),
        yesNo('decapsulation', 'Requires decapsulation?', { showIf: bgaByCustomer }),
        yesNo('substrates_singulated', 'Do the substrates need to be singulated?', { showIf: bgaByCustomer }),
        text('outline_drawing_number', 'Outline drawing number', { showIf: bga }),
        upload('outline_drawing', 'Outline drawing', { showIf: bga }),
        length('package_size', 'Package size', { showIf: bga }),
        yesNo('bga_balling', 'Balling required?', { showIf: bga }),
        text('ball_composition', 'Ball composition', { showIf: balled }),
        length('ball_size', 'Ball size', { showIf: balled }),
        length('pitch', 'Bump or lead pitch'),
        count('die_per_package', 'Die per package'),
        count('connection_count', 'Bump or wire count'),
        count('package_quantity', 'Quantity'),
        totalDieRequired(),
        text('package_description', 'Package description'),
        yesNo('photos', 'Photos during assembly?'),
        ...firstArticleFields('package'),
      ],
    },
  ],
};
