import { beforeEach, describe, expect, it, vi } from 'vitest';

const { createAuditLogEntry } = vi.hoisted(() => ({ createAuditLogEntry: vi.fn() }));
vi.mock('@/lib/audit/auditService', () => ({ createAuditLogEntry }));

import { supabaseCompanyStore } from '@/lib/companies/supabaseCompanyStore';
import { builder, failed, ok } from './supabaseBuilder';

const from = vi.fn();
const store = supabaseCompanyStore({ from } as never);

beforeEach(() => vi.clearAllMocks());

describe('supabaseCompanyStore', () => {
  it('finds a company by id, or throws', async () => {
    const read = builder(ok({ id: 'c1' }));
    from.mockReturnValue(read);
    expect(await store.find('c1')).toEqual({ id: 'c1' });
    expect(from).toHaveBeenCalledWith('companies');
    expect(read.eq).toHaveBeenCalledWith('id', 'c1');
    from.mockReturnValue(builder(failed('down')));
    await expect(store.find('c1')).rejects.toThrow('Failed to get company: down');
  });

  it('tells whether a slug is taken', async () => {
    from.mockReturnValue(builder(ok([{ id: 'c1' }])));
    expect(await store.slugTaken('acme')).toBe(true);
    from.mockReturnValue(builder(ok([])));
    expect(await store.slugTaken('acme')).toBe(false);
  });

  it('inserts and updates, answering the row or the error code', async () => {
    const write = builder(ok({ id: 'c1' }));
    from.mockReturnValue(write);
    expect(await store.insert({ name: 'Acme', slug: 'acme' })).toEqual({ ok: true, company: { id: 'c1' } });
    expect(write.insert).toHaveBeenCalledWith({ name: 'Acme', slug: 'acme' });
    from.mockReturnValue(builder(failed('dup', '23505')));
    expect(await store.update('c1', { name: 'X' })).toEqual({ ok: false, code: '23505', message: 'dup' });
    from.mockReturnValue(builder({ data: null, error: { message: 'odd' } }));
    expect(await store.update('c1', { name: 'X' })).toEqual({ ok: false, code: '', message: 'odd' });
  });

  it('removes, answering the error code on failure', async () => {
    from.mockReturnValue(builder(ok(null)));
    expect(await store.remove('c1')).toEqual({ ok: true });
    from.mockReturnValue(builder(failed('fk', '23503')));
    expect(await store.remove('c1')).toEqual({ ok: false, code: '23503', message: 'fk' });
    from.mockReturnValue(builder({ data: null, error: { message: 'odd' } }));
    expect(await store.remove('c1')).toEqual({ ok: false, code: '', message: 'odd' });
  });

  it('counts the users and the submissions made for the company', async () => {
    const sheets = builder({ count: 3, error: null });
    from.mockReturnValueOnce(builder(ok([{ id: 'u1' }, { id: 'u2' }]))).mockReturnValueOnce(sheets);
    expect(await store.usage('c1')).toEqual({ users: 2, submissions: 3 });
    expect(sheets.eq).toHaveBeenCalledWith('company_id', 'c1');
    from.mockReturnValueOnce(builder(ok([]))).mockReturnValueOnce(builder({ count: null, error: null }));
    expect(await store.usage('c1')).toEqual({ users: 0, submissions: 0 });
  });

  it('throws when a count fails', async () => {
    from.mockReturnValueOnce(builder(failed('down')));
    await expect(store.usage('c1')).rejects.toThrow('Failed to count users: down');
    from.mockReturnValueOnce(builder(ok([{ id: 'u1' }]))).mockReturnValueOnce(builder({ count: null, error: { message: 'down' } }));
    await expect(store.usage('c1')).rejects.toThrow('Failed to count submissions: down');
  });

  it('tells whether a user belongs to the company (#199)', async () => {
    const read = builder(ok({ id: 'u1' }));
    from.mockReturnValue(read);
    expect(await store.isMember('c1', 'u1')).toBe(true);
    expect(from).toHaveBeenCalledWith('profiles');
    expect(read.eq).toHaveBeenCalledWith('id', 'u1');
    expect(read.eq).toHaveBeenCalledWith('company_id', 'c1');
    from.mockReturnValue(builder(ok(null)));
    expect(await store.isMember('c1', 'u2')).toBe(false);
    from.mockReturnValue(builder(failed('down')));
    await expect(store.isMember('c1', 'u1')).rejects.toThrow('Failed to check the company user: down');
  });

  it('audits a change as a company entry', async () => {
    await store.audit({ actorId: 'a1', action: 'UPDATE', companyId: 'c1', old: { name: 'A' }, new: { name: 'B' } });
    expect(createAuditLogEntry).toHaveBeenCalledWith({
      user_id: 'a1', action: 'UPDATE', resource_type: 'company', resource_id: 'c1', old_data: { name: 'A' }, new_data: { name: 'B' },
    });
  });
});
