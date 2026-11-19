import { describe, it, expect } from 'vitest';
import { editUserValues, editUserChanges } from '@/lib/users/editUserForm';
import type { User } from '@/lib/users/types';

const user: User = {
  id: 'u1',
  email: 'ada@example.com',
  role: 'client',
  company_name: 'Acme',
  first_name: 'Ada',
  last_name: null,
  job_title: null,
  is_active: true,
  must_change_password: false,
  created_at: '',
  updated_at: '',
};

describe('editUserValues', () => {
  it('fills the form from the user, empty for missing values', () => {
    expect(editUserValues(user)).toEqual({
      first_name: 'Ada',
      last_name: '',
      job_title: '',
      company_name: 'Acme',
      email: 'ada@example.com',
    });
  });

  it('fills every missing detail as empty', () => {
    const blank = { ...user, first_name: null, company_name: null };
    expect(editUserValues(blank)).toMatchObject({ first_name: '', company_name: '' });
  });
});

describe('editUserChanges', () => {
  it('returns only the fields that differ from the user', () => {
    const values = { ...editUserValues(user), last_name: ' Lovelace ', company_name: '' };
    expect(editUserChanges(user, values)).toEqual({ ok: true, changes: { last_name: 'Lovelace', company_name: null } });
  });

  it('treats an email that differs only in case or spaces as unchanged', () => {
    expect(editUserChanges(user, { ...editUserValues(user), email: ' ADA@example.com' })).toEqual({ ok: true, changes: {} });
  });

  it('returns field errors keyed by field when a value breaks a rule', () => {
    const values = { ...editUserValues(user), first_name: 'a'.repeat(101), email: 'nope' };
    expect(editUserChanges(user, values)).toEqual({
      ok: false,
      errors: { first_name: 'First name must be 100 characters or fewer', email: 'Invalid email format' },
    });
  });
});
