import { describe, expect, it } from 'vitest';
import { accountContactSchema, CONTACT_LIMITS, EMPTY_CONTACT } from '@/lib/validation/accountContact';

const full = {
  phone: ' +1 512 555 0100 ',
  secondary_contact_name: 'Grace Hopper',
  secondary_contact_email: 'grace@acme.example',
  secondary_contact_phone: '+1 512 555 0199',
};
const issues = (input: unknown) => {
  const result = accountContactSchema.safeParse(input);
  return result.success ? {} : Object.fromEntries(result.error.issues.map((issue) => [issue.path[0], issue.message]));
};

describe('accountContactSchema', () => {
  it('trims the values and keeps them', () => {
    expect(accountContactSchema.parse(full)).toEqual({ ...full, phone: '+1 512 555 0100' });
  });

  it('stores empty or missing values as null', () => {
    expect(accountContactSchema.parse({ phone: '  ', secondary_contact_name: '' })).toEqual(EMPTY_CONTACT);
    expect(accountContactSchema.parse({})).toEqual(EMPTY_CONTACT);
  });

  it('refuses values over the column limits', () => {
    for (const [column, max] of Object.entries(CONTACT_LIMITS)) {
      const value = column.endsWith('email') ? `${'a'.repeat(max)}@x.io` : 'a'.repeat(max + 1);
      expect(issues({ ...full, [column]: value })[column]).toMatch(`${max} characters or fewer`);
    }
  });

  it('refuses an email that is not an address', () => {
    expect(issues({ ...full, secondary_contact_email: 'grace' })).toEqual({
      secondary_contact_email: 'Enter an email address like name@example.com',
    });
  });

  it('needs the secondary name and email together, and a name for a secondary phone', () => {
    expect(issues({ secondary_contact_name: 'Grace' })).toEqual({ secondary_contact_email: 'Enter the secondary contact email' });
    expect(issues({ secondary_contact_email: 'grace@acme.example' })).toEqual({ secondary_contact_name: 'Enter the secondary contact name' });
    expect(issues({ secondary_contact_phone: '+1 512' })).toEqual({ secondary_contact_name: 'Enter the secondary contact name' });
  });

  it('refuses any other field', () => {
    expect(accountContactSchema.safeParse({ ...full, role: 'admin' }).success).toBe(false);
  });
});
