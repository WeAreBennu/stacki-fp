import { describe, expect, it } from 'vitest';
import { issueApiKey } from '@/lib/apiKeys/issueApiKey';
import { revokeApiKey } from '@/lib/apiKeys/revokeApiKey';
import { hashApiKey } from '@/lib/apiKeys/hashApiKey';
import { createApiKeySchema, apiKeyIdSchema } from '@/lib/apiKeys/validation';
import { fakeApiKeyStore, KEY } from './fakeApiKeyStore';

const zeros = (length: number) => new Uint8Array(length);
const now = () => new Date('2026-12-07T12:00:00.000Z');

describe('issueApiKey', () => {
  it('stores only the hash and the prefix, audits without the secret, and returns the secret once', async () => {
    const store = fakeApiKeyStore();
    const issued = await issueApiKey({ name: 'QP ERP', actorId: 'admin-1' }, { store, randomBytes: zeros });

    expect(issued.secret).toMatch(/^qpk_A{43}$/);
    expect(store.insert).toHaveBeenCalledWith({
      name: 'QP ERP',
      prefix: 'qpk_AAAAAAAA',
      key_hash: await hashApiKey(issued.secret),
      created_by: 'admin-1',
    });
    expect(store.audit).toHaveBeenCalledWith({
      actorId: 'admin-1',
      action: 'INSERT',
      keyId: KEY.id,
      old: null,
      new: { name: 'QP ERP', prefix: 'qpk_AAAAAAAA' },
    });
    expect(JSON.stringify(store.audit.mock.calls)).not.toContain(issued.secret);
    expect(issued.key.name).toBe('QP ERP');
  });
});

describe('revokeApiKey', () => {
  it('revokes an active key at the given time and audits it', async () => {
    const store = fakeApiKeyStore([KEY]);
    const result = await revokeApiKey({ id: KEY.id, actorId: 'admin-1' }, { store, now });
    expect(result).toEqual({ ok: true, key: { ...KEY, revoked_at: '2026-12-07T12:00:00.000Z' } });
    expect(store.audit).toHaveBeenCalledWith({
      actorId: 'admin-1',
      action: 'UPDATE',
      keyId: KEY.id,
      old: { revoked_at: null },
      new: { revoked_at: '2026-12-07T12:00:00.000Z' },
    });
  });

  it('refuses an unknown key', async () => {
    expect(await revokeApiKey({ id: 'x', actorId: 'a' }, { store: fakeApiKeyStore(), now })).toEqual({ ok: false, reason: 'not_found' });
  });

  it('refuses a key that is already revoked, also when it was revoked in between', async () => {
    const revoked = { ...KEY, revoked_at: '2026-12-02T00:00:00.000Z' };
    expect(await revokeApiKey({ id: KEY.id, actorId: 'a' }, { store: fakeApiKeyStore([revoked]), now })).toEqual({
      ok: false,
      reason: 'already_revoked',
    });

    const racing = fakeApiKeyStore([KEY]);
    racing.revoke.mockResolvedValueOnce(null);
    expect(await revokeApiKey({ id: KEY.id, actorId: 'a' }, { store: racing, now })).toEqual({ ok: false, reason: 'already_revoked' });
    expect(racing.audit).not.toHaveBeenCalled();
  });
});

describe('API key validation', () => {
  it('trims the name and limits it to 100 characters', () => {
    expect(createApiKeySchema.parse({ name: '  ERP ' })).toEqual({ name: 'ERP' });
    expect(createApiKeySchema.safeParse({ name: '   ' }).success).toBe(false);
    expect(createApiKeySchema.safeParse({ name: 'x'.repeat(101) }).success).toBe(false);
  });

  it('takes only a UUID as key id', () => {
    expect(apiKeyIdSchema.safeParse(KEY.id).success).toBe(true);
    expect(apiKeyIdSchema.safeParse('nope').success).toBe(false);
  });
});
