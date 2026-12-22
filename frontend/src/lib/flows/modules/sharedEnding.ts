// Shared ending of every build sheet (board: SHARED ENDING), up to the
// shipping notice emails. The review page, missing-field summary, QP-only
// fields and notifying the salesperson are sub-project 4.
import type { FormField } from '../../forms/types';
import type { ModuleSeed } from '../types';
import { shippingSplitRule } from './quantityRules';
import { addressFields, count, group, longText, opt, optional, radio, select, text, upload, when, yesNo } from './fields';

const ACCOUNT_CARRIERS = ['fedex', 'dhl', 'ups'];
const CARRIERS = [opt('fedex', 'FedEx'), opt('dhl', 'DHL'), opt('ups', 'UPS'), opt('courier', 'Courier')];
const SPLIT_CARRIERS = [...CARRIERS, opt('customer_label', 'Customer label')];
const shipped = when('shipping.shipping_method', 'pickup', 'neq');

// Labelled as the excess address: it can sit right below the ship-to address.
const excessAddressFields = (): FormField[] =>
  addressFields('excess', { showIf: when('shipping.excess_elsewhere', 'yes') }).map((field) => ({
    ...field,
    label: `Excess materials: ${field.label.toLowerCase().replace('zip', 'ZIP')}`,
  }));

export const sharedEnding: ModuleSeed = {
  slug: 'shared-ending',
  name: 'Shipping and instructions',
  description:
    'Instructions, rejects and shipping; split quantities should add up to all builds (warning). Left out for now: saved addresses (#198) and the review page.',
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
      rules: [shippingSplitRule()],
      fields: [
        radio('shipping_method', 'Shipping method', [
          ...CARRIERS,
          opt('customer_label', 'Customer label'), opt('pickup', 'Pickup'),
        ]),
        text('account_number', 'Account number', {
          ...optional,
          helpText: 'If no account number is provided, QP will contact you for a prepaid shipping label.',
          showIf: when('shipping.shipping_method', ACCOUNT_CARRIERS, 'in'),
        }),
        upload('label_file', 'Shipping label (PDF)', {
          ...optional,
          accept: '.pdf',
          helpText: 'Optional. If you do not upload one, QP will reach out.',
          showIf: when('shipping.shipping_method', 'customer_label'),
        }),
        yesNo('multiple_addresses', 'Ship to more than one address?', { showIf: shipped }),
        ...addressFields('ship', { showIf: when('shipping.multiple_addresses', 'no') }),
        group('ship_splits', 'Addresses', [
          ...addressFields('split'),
          count('split_quantity', 'Quantity'),
          select('split_carrier', 'Carrier', SPLIT_CARRIERS),
          text('split_account_number', 'Account number', {
            ...optional,
            helpText: 'If no account number is provided, QP will contact you for a prepaid shipping label.',
            showIf: when('row.split_carrier', ACCOUNT_CARRIERS, 'in'),
          }),
        ], {
          helpText: 'Finished goods only.',
          showIf: when('shipping.multiple_addresses', 'yes'),
        }),
        yesNo('excess_elsewhere', 'Excess materials to a different address?', { showIf: shipped }),
        text('excess_which_address', 'Which shipping address should receive excess materials?', {
          helpText: 'Identify which of the shipping addresses above should receive excess materials.',
          showIf: [...when('shipping.multiple_addresses', 'yes'), ...when('shipping.excess_elsewhere', 'no')],
        }),
        ...excessAddressFields(),
        text('notice_emails', 'Shipping notice emails', optional),
      ],
    },
  ],
};
