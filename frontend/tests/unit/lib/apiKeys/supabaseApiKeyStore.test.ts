import { beforeEach, describe, expect, it, vi } from 'vitest';

const { createAuditLogEntry } = vi.hoisted(() => ({ createAuditLogEntry: vi.fn() }));
vi.mock('@/lib/audit/auditService', () => ({ createAuditLogEntry }));

import { supabaseApiKeyStore } from '@/lib/apiKeys/supabaseApiKeyStore';
import { builder, failed, ok } from '../publicApi/pgBuilder';

const from = vi.fn();
const store = supabaseApiKeyStore({ from } as never);
const COLUMNS = 'id, name, prefix, created_by, created_at, last_used_at, revoked_at';

beforeEach(() => vi.clearAllMocks());

describe('supabaseApiKeyStore', () => {
  it('lists keys newest first, never selecting the hash', async () => {
    const read = builder(ok([{ id: 'k1' }]));
    from.mockReturnValue(read);
    expect(await store.list()).toEqual([{ id: 'k1' }]);
    expect(from).toHaveBeenCalledWith('api_keys');
    expect(read.select).toHaveBeenCalledWith(COLUMNS);
    expect(read.order).toHaveBeenCalledWith('created_at', { ascending: false });
  });

  it('finds a key by id or by hash', async () => {
    const byId = builder(ok({ id: 'k1' }));
    from.mockReturnValue(byId);
    expect(await store.find('k1')).toEqual({ id: 'k1' });
    expect(byId.eq).toHaveBeenCalledWith('id', 'k1');

    const byHash = builder(ok(null));
    from.mockReturnValue(byHash);
    expect(await store.findByHash('ab')).toBeNull();
    expect(byHash.eq).toHaveBeenCalledWith('key_hash', 'ab');
  });

  it('inserts a key and answers the stored row', async () => {
    const write = builder(ok({ id: 'k1' }));
    from.mockReturnValue(write);
    const row = { name: 'ERP', prefix: 'qpk_x', key_hash: 'ab', created_by: 'a1' };
    expect(await store.insert(row)).toEqual({ id: 'k1' });
    expect(write.insert).toHaveBeenCalledWith(row);
  });

  it('revokes only a key that is not revoked yet', async () => {
    const write = builder(ok({ id: 'k1', revoked_at: 't' }));
    from.mockReturnValue(write);
    expect(await store.revoke('k1', 't')).toEqual({ id: 'k1', revoked_at: 't' });
    expect(write.update).toHaveBeenCalledWith({ revoked_at: 't' });
    expect(write.is).toHaveBeenCalledWith('revoked_at', null);
  });

  it('records the last use', async () => {
    const write = builder(ok(null));
    from.mockReturnValue(write);
    await store.touch('k1', 't');
    expect(write.update).toHaveBeenCalledWith({ last_used_at: 't' });
    expect(write.eq).toHaveBeenCalledWith('id', 'k1');
  });

  it('throws with the action when the database fails', async () => {
    from.mockReturnValue(builder(failed('down')));
    await expect(store.list()).rejects.toThrow('Failed to list API keys: down');
    await expect(store.touch('k1', 't')).rejects.toThrow('Failed to record API key use: down');
  });

  it('writes the audit entry as an api_key resource', async () => {
    await store.audit({ actorId: 'a1', action: 'INSERT', keyId: 'k1', old: null, new: { name: 'ERP' } });
    expect(createAuditLogEntry).toHaveBeenCalledWith({
      user_id: 'a1',
      action: 'INSERT',
      resource_type: 'api_key',
      resource_id: 'k1',
      old_data: null,
      new_data: { name: 'ERP' },
    });
  });
});
