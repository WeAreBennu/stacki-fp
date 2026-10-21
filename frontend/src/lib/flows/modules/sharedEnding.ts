// Shared ending of every build sheet (board: SHARED ENDING), up to the
// shipping notice emails. The review page, missing-field summary, QP-only
// fields and notifying the salesperson are sub-project 4.
import type { ModuleSeed } from '../types';
import { count, group, longText, opt, optional, radio, text, when, yesNo } from './fields';

const shipped = when('shipping.shipping_method', 'pickup', 'neq');

export const sharedEnding: ModuleSeed = {
  slug: 'shared-ending',
  name: 'Shipping and instructions',
  description:
    'Instructions, rejects and shipping. Left out for now: rich text, saved addresses, quantity splits adding up to the total, the review page and QP-only fields (sub-projects 3 and 4, rules layer).',
  steps: [
    {
      id: 'instructions',
      title: 'Instructions',
      fields: [
        longText('special_instructions', 'Special instructions', optional),
        radio('reject_disposition', 'Reject parts disposition', [
          opt('return', 'Return'), opt('bag_and_tag', 'Bag and tag'), opt('destroy', 'Destroy'),
        ]),
      ],
    },
    {
      id: 'shipping',
      title: 'Shipping',
      fields: [
        radio('shipping_method', 'Shipping method', [
          opt('fedex', 'FedEx'), opt('dhl', 'DHL'), opt('ups', 'UPS'), opt('courier', 'Courier'),
          opt('customer_label', 'Customer label'), opt('pickup', 'Pickup'),
        ]),
        text('account_number', 'Account number', {
          showIf: when('shipping.shipping_method', ['fedex', 'dhl', 'ups', 'courier'], 'in'),
        }),
        text('label_method', 'How the label is provided', {
          showIf: when('shipping.shipping_method', 'customer_label'),
        }),
        yesNo('multiple_addresses', 'Ship to more than one address?', { showIf: shipped }),
        longText('ship_address', 'Ship-to address', { showIf: when('shipping.multiple_addresses', 'no') }),
        group('ship_splits', 'Addresses', [longText('split_address', 'Address'), count('split_quantity', 'Quantity')], {
          showIf: when('shipping.multiple_addresses', 'yes'),
        }),
        yesNo('excess_elsewhere', 'Excess materials to a different address?', { showIf: shipped }),
        longText('excess_address', 'Excess materials address', { showIf: when('shipping.excess_elsewhere', 'yes') }),
        text('notice_emails', 'Shipping notice emails', optional),
      ],
    },
  ],
};
