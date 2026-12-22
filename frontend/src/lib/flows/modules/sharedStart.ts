// Shared start of every build sheet (board: SHARED START). Services and die
// arrival are asked by the flow's own Services step, not here.
import type { ModuleSeed } from '../types';
import { email, group, LENGTH_UNITS, longText, opt, optional, radio, select, text, when, yesNo } from './fields';

export const sharedStart: ModuleSeed = {
  slug: 'shared-start',
  name: 'Start',
  description:
    'Contacts, payment, delivery and the default unit. The company fields are prefilled on a new draft from the client company (#198), and the account contact details from the account (#125, #222).',
  steps: [
    {
      id: 'contacts',
      title: 'Contacts',
      description:
        'Your company and contact details are filled in from your account. Changes here apply to this build sheet only.',
      fields: [
        // Prefilled on a new draft (src/lib/flows/headerPrefill.ts); stored as entered.
        text('company_name', 'Company', optional),
        longText('company_address', 'Company address', optional),
        text('company_phone', 'Company phone', { type: 'tel', ...optional }),
        email('company_email', 'Company email', optional),
        // From the user's own account (#125, #222); stored as entered.
        text('your_name', 'Your name', optional),
        email('your_email', 'Your email', optional),
        text('your_phone', 'Your phone', { type: 'tel', ...optional }),
        yesNo('add_secondary', 'Add a secondary contact?'),
        group('secondary_contacts', 'Secondary contacts', [
          text('contact_name', 'Name'),
          email('contact_email', 'Email'),
          text('contact_phone', 'Phone', { type: 'tel', ...optional }),
        ], { showIf: when('contacts.add_secondary', 'yes') }),
      ],
    },
    {
      id: 'order',
      title: 'Order',
      fields: [
        radio('payment_method', 'How will you pay?', [
          opt('purchase_order', 'Purchase order'),
          opt('card_or_wire', 'Credit card or wire transfer'),
        ]),
        text('po_number', 'PO number', {
          ...optional,
          helpText: 'Optional for quotes; required before final build.',
          showIf: when('order.payment_method', 'purchase_order'),
        }),
        yesNo('medical', 'Medical job?'),
        radio('dpas', 'DPAS rated?', [opt('do', 'DO'), opt('dx', 'DX'), opt('no', 'No')]),
        text('dpas_rating', 'Full rating from the PO, e.g. DO-A1', {
          ...optional,
          showIf: when('order.dpas', 'no', 'neq'),
        }),
        yesNo('itar', 'ITAR controlled?', {
          helpText:
            'If yes, do not enter ITAR-controlled data in this portal. Send it to QP separately.',
        }),
      ],
    },
    {
      id: 'delivery',
      title: 'Delivery',
      rules: [
        {
          id: 'delivery_speed_charge',
          field: 'delivery_speed',
          operator: 'eq',
          right: { value: 'standard' },
          severity: 'warning',
          message: 'Additional charges will apply for this selection.',
        },
      ],
      fields: [
        radio('delivery_speed', 'Delivery speed', [
          opt('standard', 'Standard'),
          opt('expedite', 'Expedite'),
          opt('premium', 'Premium'),
        ], {
          helpText: 'See your quote for delivery cycle time.',
        }),
        yesNo('partial_shipments', 'OK to ship partial orders?'),
      ],
    },
    {
      id: 'measurements',
      title: 'Measurements',
      fields: [
        // Read by src/lib/flows/defaultUnit.ts.
        select('default_unit', 'Default unit of measurement', LENGTH_UNITS, {
          ...optional,
          helpText:
            'Fills in the unit on measurements you have not entered yet. You can still change it on any field. Wafer diameter always asks for its own unit.',
        }),
      ],
    },
  ],
};
