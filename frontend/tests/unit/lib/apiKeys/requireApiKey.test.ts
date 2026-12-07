import { describe, expect, it } from 'vitest';
import { requireApiKey } from '@/lib/apiKeys/requireApiKey';
import { hashApiKey } from '@/lib/apiKeys/hashApiKey';
import { fakeApiKeyStore, KEY } from './fakeApiKeyStore';

const SECRET = 'qpk_secret-value';
const now = () => new Date('2026-12-07T12:00:00.000Z');
const request = (authorization?: string) =>
  new Request('http://localhost/api/v1/submissions', { headers: authorization ? { authorization } : {} });

async function storeWith(key = KEY) {
  return fakeApiKeyStore([key], { [key.id]: await hashApiKey(SECRET) });
}

async function errorOf(response: unknown) {
  expect(response).toBeInstanceOf(Response);
  const res = response as Response;
  return { status: res.status, body: await res.json() };
}

describe('requireApiKey', () => {
  it('returns the caller for a valid key and records when it was used', async () => {
    const store = await storeWith();
    expect(await requireApiKey(request(`Bearer ${SECRET}`), { store, now })).toEqual({ keyId: KEY.id, name: 'QP ERP' });
    expect(store.touch).toHaveBeenCalledWith(KEY.id, '2026-12-07T12:00:00.000Z');
  });

  it('still lets the read through when recording the use fails', async () => {
    const store = await storeWith();
    store.touch.mockRejectedValueOnce(new Error('down'));
    expect(await requireApiKey(request(`Bearer ${SECRET}`), { store, now })).toEqual({ keyId: KEY.id, name: 'QP ERP' });
  });

  it('answers 401 missing_api_key without a Bearer header', async () => {
    const store = await storeWith();
    expect(await errorOf(await requireApiKey(request(), { store, now }))).toEqual({
      status: 401,
      body: { error: { code: 'missing_api_key', message: 'Send an API key as Authorization: Bearer <key>.' } },
    });
    expect(store.findByHash).not.toHaveBeenCalled();
  });

  it('answers 401 invalid_api_key for a token that is not a key, without a lookup', async () => {
    const store = await storeWith();
    const { status, body } = await errorOf(await requireApiKey(request('Bearer eyJhbGciOi.jwt'), { store, now }));
    expect(status).toBe(401);
    expect(body.error.code).toBe('invalid_api_key');
    expect(store.findByHash).not.toHaveBeenCalled();
  });

  it('answers the same 401 for an unknown key and a revoked one', async () => {
    const unknown = await errorOf(await requireApiKey(request('Bearer qpk_other'), { store: await storeWith(), now }));
    const revokedStore = await storeWith({ ...KEY, revoked_at: '2026-12-02T00:00:00.000Z' });
    const revoked = await errorOf(await requireApiKey(request(`Bearer ${SECRET}`), { store: revokedStore, now }));
    expect(unknown).toEqual(revoked);
    expect(revoked.body.error.code).toBe('invalid_api_key');
    expect(revokedStore.touch).not.toHaveBeenCalled();
  });
});
