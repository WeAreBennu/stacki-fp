import { describe, expect, it, vi } from 'vitest';
import { issueApiKeyRequest, listApiKeysRequest, revokeApiKeyRequest } from '@/lib/apiKeys/apiKeyRequests';
import { ALREADY_REVOKED_MESSAGE, KEY_NOT_FOUND_MESSAGE, revokeApiKeyResponse } from '@/lib/apiKeys/apiKeyResponses';
import { KEY } from './fakeApiKeyStore';

const reply = (body: unknown, ok = true, status = 200) => ({ ok, status, json: async () => body });

describe('API key requests', () => {
  it('lists, issues and revokes through the fetcher', async () => {
    const fetcher = vi.fn().mockResolvedValue(reply([KEY]));
    expect(await listApiKeysRequest(fetcher)).toEqual({ ok: true, data: [KEY] });
    expect(fetcher).toHaveBeenCalledWith('/api/api-keys', { method: 'GET' });

    fetcher.mockResolvedValue(reply({ key: KEY, secret: 's' }, true, 201));
    expect(await issueApiKeyRequest(fetcher, 'ERP')).toEqual({ ok: true, data: { key: KEY, secret: 's' } });
    expect(fetcher).toHaveBeenLastCalledWith('/api/api-keys', expect.objectContaining({ method: 'POST', body: '{"name":"ERP"}' }));

    fetcher.mockResolvedValue(reply({ error: 'gone' }, false, 404));
    expect(await revokeApiKeyRequest(fetcher, KEY.id)).toEqual({ ok: false, message: 'gone', errors: {} });
    expect(fetcher).toHaveBeenLastCalledWith(`/api/api-keys/${KEY.id}`, { method: 'DELETE' });
  });
});

describe('revokeApiKeyResponse', () => {
  it('answers the key, 404 or 409', async () => {
    const done = revokeApiKeyResponse({ ok: true, key: KEY });
    expect([done.status, await done.json()]).toEqual([200, KEY]);
    const missing = revokeApiKeyResponse({ ok: false, reason: 'not_found' });
    expect([missing.status, await missing.json()]).toEqual([404, { error: KEY_NOT_FOUND_MESSAGE }]);
    const twice = revokeApiKeyResponse({ ok: false, reason: 'already_revoked' });
    expect([twice.status, await twice.json()]).toEqual([409, { error: ALREADY_REVOKED_MESSAGE }]);
  });
});
