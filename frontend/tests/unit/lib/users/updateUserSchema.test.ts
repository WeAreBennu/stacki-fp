// updateUserSchema: the admin edit fields (#197). Limits mirror the profiles
// CHECK constraints (20260924120000_profiles_account_details.sql).

import { describe, it, expect } from 'vitest';
import { updateUserSchema } from '@/lib/users/validation';

const parse = (input: unknown) => updateUserSchema.safeParse(input);
const messages = (input: unknown) => {
  const result = parse(input);
  return result.success ? [] : result.error.issues.map((issue) => issue.message);
};

describe('updateUserSchema: names and job title', () => {
  it('accepts first name, last name and job title, trimmed', () => {
    expect(parse({ first_name: ' Ada ', last_name: 'Lovelace', job_title: 'Engineer ' })).toEqual({
      success: true,
      data: { first_name: 'Ada', last_name: 'Lovelace', job_title: 'Engineer' },
    });
  });

  it.each(['first_name', 'last_name', 'job_title'])('accepts 100 characters of %s and refuses 101', (field) => {
    expect(parse({ [field]: 'a'.repeat(100) }).success).toBe(true);
    expect(messages({ [field]: 'a'.repeat(101) })[0]).toMatch(/100 characters or fewer/);
  });

  it.each(['first_name', 'last_name', 'job_title'])('clears %s when given an empty or blank value', (field) => {
    expect(parse({ [field]: '  ' })).toEqual({ success: true, data: { [field]: null } });
    expect(parse({ [field]: null })).toEqual({ success: true, data: { [field]: null } });
  });

  it('leaves a field out when it is not given, so a partial update keeps it', () => {
    expect(parse({ first_name: 'Ada' })).toEqual({ success: true, data: { first_name: 'Ada' } });
  });
});

describe('updateUserSchema: company and email', () => {
  it('takes a company id, and clears the company on null or an empty choice', () => {
    const id = '3f1f8e8e-1a2b-4c3d-9e8f-0a1b2c3d4e5f';
    expect(parse({ company_id: id })).toEqual({ success: true, data: { company_id: id } });
    expect(parse({ company_id: '' })).toEqual({ success: true, data: { company_id: null } });
    expect(parse({ company_id: null })).toEqual({ success: true, data: { company_id: null } });
    expect(messages({ company_id: 'Acme' })[0]).toBe('Choose a company from the list');
  });

  it('trims and lowercases the email, as the sign-in stores it', () => {
    expect(parse({ email: ' Ada@Example.COM ' })).toEqual({ success: true, data: { email: 'ada@example.com' } });
  });

  it('refuses a blank email: a sign-in cannot be cleared', () => {
    expect(messages({ email: ' ' })[0]).toBe('Email is required');
  });

  it('drops unknown fields, so must_change_password cannot be set here', () => {
    expect(messages({ must_change_password: true })[0]).toContain('At least one field');
  });

  it('accepts reactivating a user', () => {
    expect(parse({ is_active: true })).toEqual({ success: true, data: { is_active: true } });
  });
});
