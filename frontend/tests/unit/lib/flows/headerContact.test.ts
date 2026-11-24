import { describe, expect, it } from 'vitest';
import { emptyAnswers } from '@/lib/flows/answers';
import { headerContact, headerContactChanged } from '@/lib/flows/headerContact';
import { EMPTY_CONTACT } from '@/lib/validation/accountContact';

const saved = { phone: '+1 111', secondary_contact_name: 'Alan', secondary_contact_email: 'alan@acme.example', secondary_contact_phone: null };
const withContacts = (contacts: Record<string, unknown>) => ({ ...emptyAnswers(), start: { contacts } });
const row = (values: Record<string, unknown>) => ({ add_secondary: 'yes', secondary_contacts: [values] });

describe('headerContact', () => {
  it('keeps every saved value when the header has none', () => {
    expect(headerContact(emptyAnswers(), saved)).toEqual(saved);
    expect(headerContact(withContacts({ add_secondary: 'no', secondary_contacts: [{ contact_name: 'X' }] }), saved)).toEqual(saved);
    expect(headerContact(withContacts({ add_secondary: 'yes', secondary_contacts: [] }), saved)).toEqual(saved);
    expect(headerContact(withContacts({ add_secondary: 'yes' }), saved)).toEqual(saved);
  });

  it('takes the trimmed phone and the first secondary contact from the header', () => {
    const answers = withContacts({
      your_phone: ' +1 222 ',
      ...row({ contact_name: ' Grace ', contact_email: 'grace@acme.example', contact_phone: '+1 333' }),
    });
    expect(headerContact(answers, saved)).toEqual({
      phone: '+1 222', secondary_contact_name: 'Grace', secondary_contact_email: 'grace@acme.example', secondary_contact_phone: '+1 333',
    });
  });

  it('reads an emptied phone and blanks in the secondary row as empty', () => {
    const answers = withContacts({ your_phone: ' ', ...row({ contact_name: 'Grace' }) });
    expect(headerContact(answers, saved)).toEqual({ ...EMPTY_CONTACT, secondary_contact_name: 'Grace' });
    expect(headerContact(withContacts({ your_phone: 42 }), saved).phone).toBeNull();
    expect(headerContact(withContacts(row({ contact_email: 'g@acme.example' })), saved).secondary_contact_name).toBeNull();
  });
});

describe('headerContactChanged', () => {
  it('is false while the header matches the account, even when your_name or your_email is edited (#222)', () => {
    expect(
      headerContactChanged(
        withContacts({
          your_name: 'Different Name',
          your_email: 'other@acme.example',
          your_phone: '+1 111',
          ...row({ contact_name: 'Alan', contact_email: 'alan@acme.example' }),
        }),
        saved,
      ),
    ).toBe(false);
  });

  it('is true once a person-level value differs', () => {
    expect(headerContactChanged(withContacts({ your_phone: '+1 999' }), saved)).toBe(true);
    expect(headerContactChanged(withContacts(row({ contact_name: 'Grace', contact_email: 'g@acme.example' })), EMPTY_CONTACT)).toBe(true);
  });
});
