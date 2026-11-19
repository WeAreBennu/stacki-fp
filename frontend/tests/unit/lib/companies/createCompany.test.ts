import { describe, expect, it, vi } from 'vitest';
import { createCompany } from '@/lib/companies/createCompany';
import { fakeStore } from './fakeStore';

const run = (store = fakeStore(), name = 'Acme Inc') => createCompany({ input: { name }, actorId: 'admin-1' }, store);

describe('createCompany', () => {
  it('inserts the company with a slug from its name and audits it', async () => {
    const store = fakeStore();
    const result = await run(store);
    expect(store.insert).toHaveBeenCalledWith({ name: 'Acme Inc', slug: 'acme-inc' });
    expect(result).toMatchObject({ ok: true, company: { id: 'new', slug: 'acme-inc' } });
    expect(store.audit).toHaveBeenCalledWith(expect.objectContaining({ actorId: 'admin-1', action: 'INSERT', companyId: 'new', old: null }));
  });

  it('numbers the slug when it is taken, and falls back to "company"', async () => {
    const store = fakeStore({ slugTaken: vi.fn(async (slug: string) => slug === 'company') });
    await run(store, '***');
    expect(store.insert).toHaveBeenCalledWith({ name: '***', slug: 'company-2' });
  });

  it('refuses a name another company has', async () => {
    const store = fakeStore({ insert: vi.fn(async () => ({ ok: false as const, code: '23505', message: 'dup' })) });
    expect(await run(store)).toEqual({ ok: false, reason: 'name_taken' });
    expect(store.audit).not.toHaveBeenCalled();
  });

  it('throws on any other failure', async () => {
    const store = fakeStore({ insert: vi.fn(async () => ({ ok: false as const, code: 'XX', message: 'down' })) });
    await expect(run(store)).rejects.toThrow('Failed to create company: down');
  });
});
