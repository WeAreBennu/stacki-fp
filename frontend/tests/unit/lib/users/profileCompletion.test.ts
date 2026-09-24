import { describe, it, expect } from 'vitest';
import { isProfileComplete } from '@/lib/users/profileCompletion';

const client = { role: 'client' as const, first_name: 'Ada', last_name: 'Lovelace', company_name: 'Acme' };

describe('isProfileComplete', () => {
  it('is complete for a client with first name, last name and company', () => {
    expect(isProfileComplete(client)).toBe(true);
  });

  it.each(['first_name', 'last_name', 'company_name'] as const)('is incomplete when a client is missing %s', (key) => {
    expect(isProfileComplete({ ...client, [key]: null })).toBe(false);
  });

  it('treats whitespace-only values as missing', () => {
    expect(isProfileComplete({ ...client, first_name: '   ' })).toBe(false);
  });

  it('is always complete for staff, who do not fill in the account page', () => {
    const blank = { first_name: null, last_name: null, company_name: null };
    expect(isProfileComplete({ role: 'admin', ...blank })).toBe(true);
    expect(isProfileComplete({ role: 'developer', ...blank })).toBe(true);
  });
});
