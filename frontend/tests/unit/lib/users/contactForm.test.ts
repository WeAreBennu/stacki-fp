import { describe, expect, it } from 'vitest';
import { contactValues, OWN_PHONE_FIELD, SECONDARY_FIELDS } from '@/lib/users/contactForm';
import { CONTACT_COLUMNS } from '@/lib/validation/accountContact';

describe('contactForm', () => {
  it('has one input per contact column, own phone first', () => {
    expect([OWN_PHONE_FIELD, ...SECONDARY_FIELDS].map((field) => field.name)).toEqual([...CONTACT_COLUMNS]);
  });

  it('shows saved values and empty strings for what is missing', () => {
    expect(contactValues({ phone: '+1', secondary_contact_name: null })).toEqual({
      phone: '+1', secondary_contact_name: '', secondary_contact_email: '', secondary_contact_phone: '',
    });
  });
});
