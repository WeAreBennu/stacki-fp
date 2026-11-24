import { describe, expect, it, vi } from 'vitest';
import { companyChanges, editCompany } from '@/lib/companies/editCompany';
import { ACME, fakeStore } from './fakeStore';

const run = (input: object, store = fakeStore(), companyId = 'c1') =>
  editCompany({ companyId, input, actorId: 'admin-1' }, store);

describe('companyChanges', () => {
  it('keeps only the fields that differ', () => {
    expect(companyChanges(ACME, { name: 'Acme Inc', billing_city: null, notes: 'Net 30' })).toEqual({
      old: { billing_city: 'Austin', notes: null },
      new: { billing_city: null, notes: 'Net 30' },
    });
  });
});

describe('editCompany', () => {
  it('writes and audits only the changed fields', async () => {
    const store = fakeStore();
    const result = await run({ name: 'Acme Ltd', billing_city: 'Austin' }, store);
    expect(store.update).toHaveBeenCalledWith('c1', { name: 'Acme Ltd' });
    expect(store.audit).toHaveBeenCalledWith({ actorId: 'admin-1', action: 'UPDATE', companyId: 'c1', old: { name: 'Acme Inc' }, new: { name: 'Acme Ltd' } });
    expect(result).toEqual({ ok: true, company: { ...ACME, name: 'Acme Ltd' } });
  });

  it('writes nothing when nothing changed', async () => {
    const store = fakeStore();
    expect(await run({ name: 'Acme Inc' }, store)).toEqual({ ok: true, company: ACME });
    expect(store.update).not.toHaveBeenCalled();
  });

  it('answers not_found for an unknown company', async () => {
    expect(await run({ name: 'X' }, fakeStore(), 'nope')).toEqual({ ok: false, reason: 'not_found' });
  });

  it('refuses a name another company has', async () => {
    const store = fakeStore({ update: vi.fn(async () => ({ ok: false as const, code: '23505', message: 'dup' })) });
    expect(await run({ name: 'Globex' }, store)).toEqual({ ok: false, reason: 'name_taken' });
  });

  it('throws on any other failure', async () => {
    const store = fakeStore({ update: vi.fn(async () => ({ ok: false as const, code: 'XX', message: 'down' })) });
    await expect(run({ name: 'Globex' }, store)).rejects.toThrow('Failed to update company: down');
  });
});
