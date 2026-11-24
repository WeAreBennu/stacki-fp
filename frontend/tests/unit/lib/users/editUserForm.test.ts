import { describe, it, expect } from 'vitest';
import { editUserValues, editUserChanges } from '@/lib/users/editUserForm';
import type { User } from '@/lib/users/types';

const ACME = '3f1f8e8e-1a2b-4c3d-9e8f-0a1b2c3d4e5f';

const user: User = {
  id: 'u1',
  email: 'ada@example.com',
  role: 'client',
  company_id: ACME,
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
      company_id: ACME,
      email: 'ada@example.com',
    });
  });

  it('fills every missing detail as empty', () => {
    const blank = { ...user, first_name: null, company_id: null };
    expect(editUserValues(blank)).toMatchObject({ first_name: '', company_id: '' });
  });
});

describe('editUserChanges', () => {
  it('returns only the fields that differ from the user', () => {
    const values = { ...editUserValues(user), last_name: ' Lovelace ', company_id: '' };
    const staff = { ...user, role: 'admin' as const };
    expect(editUserChanges(staff, values)).toEqual({ ok: true, changes: { last_name: 'Lovelace', company_id: null } });
  });

  it('keeps a client with a company', () => {
    expect(editUserChanges(user, { ...editUserValues(user), company_id: '' })).toEqual({
      ok: false,
      errors: { company_id: "Choose the client's company" },
    });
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
