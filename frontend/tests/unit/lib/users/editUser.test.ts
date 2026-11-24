// editUser (#197): an admin changes a user's details, email or status.
// The sign-in email is changed first, then the profile; when the profile
// write fails the sign-in email is put back.

import { describe, it, expect, vi } from 'vitest';
import { editUser, userChanges, type EditUserDeps } from '@/lib/users/editUser';
import type { User } from '@/lib/users/types';

const before: User = {
  id: 'u1',
  email: 'old@example.com',
  role: 'client',
  company_id: 'c1',
  first_name: null,
  last_name: 'Lovelace',
  job_title: null,
  is_active: false,
  must_change_password: false,
  created_at: '2026-11-01T00:00:00Z',
  updated_at: '2026-11-01T00:00:00Z',
};

function deps(overrides: Partial<EditUserDeps> = {}): EditUserDeps {
  return {
    getProfile: vi.fn(async () => before),
    emailTaken: vi.fn(async () => false),
    setAuthEmail: vi.fn(async () => 'ok' as const),
    companyAssignable: vi.fn(async () => true),
    updateProfile: vi.fn(async (_id, changes) => ({ ok: true as const, user: { ...before, ...changes } })),
    audit: vi.fn(async () => {}),
    mainContactCompany: vi.fn(async () => null),
    auditMainContactCleared: vi.fn(async () => {}),
    ...overrides,
  };
}

const run = (input: Parameters<typeof editUser>[0]['input'], d: EditUserDeps) =>
  editUser({ userId: 'u1', actorId: 'admin1', input }, d);

describe('userChanges', () => {
  it('keeps only the fields whose value differs, with old and new values', () => {
    expect(userChanges(before, { first_name: 'Ada', last_name: 'Lovelace', company_id: null })).toEqual({
      old: { first_name: null, company_id: 'c1' },
      new: { first_name: 'Ada', company_id: null },
    });
  });
});

describe('editUser: details', () => {
  it('writes only the changed fields and audits old and new values', async () => {
    const d = deps();
    const result = await run({ first_name: 'Ada', last_name: 'Lovelace', is_active: true }, d);
    expect(result).toEqual({ ok: true, user: { ...before, first_name: 'Ada', is_active: true } });
    expect(d.updateProfile).toHaveBeenCalledWith('u1', { first_name: 'Ada', is_active: true });
    expect(d.setAuthEmail).not.toHaveBeenCalled();
    expect(d.audit).toHaveBeenCalledWith({
      actorId: 'admin1',
      userId: 'u1',
      old: { first_name: null, is_active: false },
      new: { first_name: 'Ada', is_active: true },
    });
  });

  it('writes and audits nothing when nothing changed', async () => {
    const d = deps();
    expect(await run({ company_id: 'c1' }, d)).toEqual({ ok: true, user: before });
    expect(d.updateProfile).not.toHaveBeenCalled();
    expect(d.audit).not.toHaveBeenCalled();
  });

  it('refuses a change that leaves a client without an active company, writing nothing', async () => {
    const d = deps();
    expect(await run({ company_id: null }, d)).toEqual({ ok: false, reason: 'company_required' });
    const inactive = deps({ companyAssignable: vi.fn(async () => false) });
    expect(await run({ company_id: 'c2' }, inactive)).toEqual({ ok: false, reason: 'company_inactive' });
    expect(d.updateProfile).not.toHaveBeenCalled();
    expect(inactive.updateProfile).not.toHaveBeenCalled();
  });

  it('reports a user that does not exist', async () => {
    const d = deps({ getProfile: vi.fn(async () => null) });
    expect(await run({ first_name: 'Ada' }, d)).toEqual({ ok: false, reason: 'not_found' });
  });

  it('throws when the profile write fails and no email changed', async () => {
    const d = deps({ updateProfile: vi.fn(async () => ({ ok: false as const, code: '23514', message: 'check' })) });
    await expect(run({ first_name: 'Ada' }, d)).rejects.toThrow('Failed to update user: check');
    expect(d.setAuthEmail).not.toHaveBeenCalled();
    expect(d.audit).not.toHaveBeenCalled();
  });
});

describe('editUser: email', () => {
  it('changes the sign-in email before the profile', async () => {
    const order: string[] = [];
    const d = deps({
      setAuthEmail: vi.fn(async () => (order.push('auth'), 'ok' as const)),
      updateProfile: vi.fn(async (_id, changes) => (order.push('profile'), { ok: true as const, user: { ...before, ...changes } })),
    });
    const result = await run({ email: 'new@example.com' }, d);
    expect(result).toMatchObject({ ok: true, user: { email: 'new@example.com' } });
    expect(d.emailTaken).toHaveBeenCalledWith('new@example.com', 'u1');
    expect(d.setAuthEmail).toHaveBeenCalledWith('u1', 'new@example.com');
    expect(order).toEqual(['auth', 'profile']);
  });

  it('refuses an email another profile uses, touching nothing', async () => {
    const d = deps({ emailTaken: vi.fn(async () => true) });
    expect(await run({ email: 'taken@example.com' }, d)).toEqual({ ok: false, reason: 'email_taken' });
    expect(d.setAuthEmail).not.toHaveBeenCalled();
    expect(d.updateProfile).not.toHaveBeenCalled();
  });

  it('refuses an email another sign-in uses', async () => {
    const d = deps({ setAuthEmail: vi.fn(async () => 'taken' as const) });
    expect(await run({ email: 'taken@example.com' }, d)).toEqual({ ok: false, reason: 'email_taken' });
    expect(d.updateProfile).not.toHaveBeenCalled();
  });

  it('leaves the profile alone when the sign-in update fails', async () => {
    const d = deps({ setAuthEmail: vi.fn(async () => { throw new Error('Failed to change sign-in email: down'); }) });
    await expect(run({ email: 'new@example.com', first_name: 'Ada' }, d)).rejects.toThrow('down');
    expect(d.updateProfile).not.toHaveBeenCalled();
    expect(d.audit).not.toHaveBeenCalled();
  });

  it('puts the sign-in email back when the profile write fails', async () => {
    const d = deps({ updateProfile: vi.fn(async () => ({ ok: false as const, code: 'XX000', message: 'boom' })) });
    await expect(run({ email: 'new@example.com' }, d)).rejects.toThrow('Failed to update user: boom');
    expect(d.setAuthEmail).toHaveBeenNthCalledWith(2, 'u1', 'old@example.com');
    expect(d.audit).not.toHaveBeenCalled();
  });

  it('says so when putting the sign-in email back fails too', async () => {
    const setAuthEmail = vi.fn().mockResolvedValueOnce('ok').mockRejectedValueOnce(new Error('auth down'));
    const d = deps({ setAuthEmail, updateProfile: vi.fn(async () => ({ ok: false as const, code: 'XX000', message: 'boom' })) });
    await expect(run({ email: 'new@example.com' }, d)).rejects.toThrow(
      'Failed to update user: boom (and the sign-in email could not be put back: auth down)',
    );
  });

  it('treats a profile email clash (a race) as taken, after putting the sign-in back', async () => {
    const d = deps({ updateProfile: vi.fn(async () => ({ ok: false as const, code: '23505', message: 'dup' })) });
    expect(await run({ email: 'new@example.com' }, d)).toEqual({ ok: false, reason: 'email_taken' });
    expect(d.setAuthEmail).toHaveBeenNthCalledWith(2, 'u1', 'old@example.com');
  });

  it('throws on a profile clash when the sign-in email could not be put back', async () => {
    const setAuthEmail = vi.fn().mockResolvedValueOnce('ok').mockRejectedValueOnce(new Error('auth down'));
    const d = deps({ setAuthEmail, updateProfile: vi.fn(async () => ({ ok: false as const, code: '23505', message: 'dup' })) });
    await expect(run({ email: 'new@example.com' }, d)).rejects.toThrow('could not be put back: auth down');
  });

  it('throws on a unique violation that is not about the email', async () => {
    const d = deps({ updateProfile: vi.fn(async () => ({ ok: false as const, code: '23505', message: 'dup' })) });
    await expect(run({ first_name: 'Ada' }, d)).rejects.toThrow('Failed to update user: dup');
  });
});

describe('editUser: main contact (#199)', () => {
  it('audits the cleared main contact when the main contact moves to another company', async () => {
    const d = deps({ mainContactCompany: vi.fn(async () => 'c1') });
    await run({ company_id: '2b1c1f8e-1a2b-4c3d-9e8f-0a1b2c3d4e5f' }, d);
    expect(d.mainContactCompany).toHaveBeenCalledWith('u1');
    expect(d.auditMainContactCleared).toHaveBeenCalledWith({ actorId: 'admin1', userId: 'u1', companyId: 'c1' });
  });

  it('does not look for a main contact when the company is not changing', async () => {
    const d = deps();
    await run({ first_name: 'Ada' }, d);
    expect(d.mainContactCompany).not.toHaveBeenCalled();
    expect(d.auditMainContactCleared).not.toHaveBeenCalled();
  });

  it('audits nothing more when the user was not a main contact', async () => {
    const d = deps();
    await run({ company_id: '2b1c1f8e-1a2b-4c3d-9e8f-0a1b2c3d4e5f' }, d);
    expect(d.mainContactCompany).toHaveBeenCalled();
    expect(d.auditMainContactCleared).not.toHaveBeenCalled();
  });
});
