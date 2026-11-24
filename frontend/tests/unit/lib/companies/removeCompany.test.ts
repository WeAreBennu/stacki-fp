import { describe, expect, it, vi } from 'vitest';
import { removeCompany } from '@/lib/companies/removeCompany';
import { ACME, fakeStore } from './fakeStore';

const run = (store = fakeStore(), companyId = 'c1') => removeCompany({ companyId, actorId: 'admin-1' }, store);

describe('removeCompany', () => {
  it('deletes an unused company and audits the deleted row', async () => {
    const store = fakeStore();
    expect(await run(store)).toEqual({ ok: true });
    expect(store.remove).toHaveBeenCalledWith('c1');
    expect(store.audit).toHaveBeenCalledWith({ actorId: 'admin-1', action: 'DELETE', companyId: 'c1', old: ACME, new: null });
  });

  it('answers not_found for an unknown company', async () => {
    expect(await run(fakeStore(), 'nope')).toEqual({ ok: false, reason: 'not_found' });
  });

  it.each([{ users: 1, submissions: 0 }, { users: 0, submissions: 2 }])('refuses a company in use (%o)', async (usage) => {
    const store = fakeStore({ usage: vi.fn(async () => usage) });
    expect(await run(store)).toEqual({ ok: false, reason: 'in_use', usage });
    expect(store.remove).not.toHaveBeenCalled();
  });

  it('refuses when the database finds a user added in between', async () => {
    const usage = vi.fn().mockResolvedValueOnce({ users: 0, submissions: 0 }).mockResolvedValueOnce({ users: 1, submissions: 0 });
    const store = fakeStore({ usage, remove: vi.fn(async () => ({ ok: false as const, code: '23503', message: 'fk' })) });
    expect(await run(store)).toEqual({ ok: false, reason: 'in_use', usage: { users: 1, submissions: 0 } });
    expect(store.audit).not.toHaveBeenCalled();
  });

  it('throws on any other failure', async () => {
    const store = fakeStore({ remove: vi.fn(async () => ({ ok: false as const, code: 'XX', message: 'down' })) });
    await expect(run(store)).rejects.toThrow('Failed to delete company: down');
  });
});
