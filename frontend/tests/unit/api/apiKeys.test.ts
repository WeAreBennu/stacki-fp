// Admin API key routes: admins only; issue returns the secret once.
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  store: { list: vi.fn() },
  issueApiKey: vi.fn(),
  revokeApiKey: vi.fn(),
}));
vi.mock('@/lib/db/supabase', () => ({ createServerClient: vi.fn(() => ({})) }));
vi.mock('@/lib/apiKeys/supabaseApiKeyStore', () => ({ supabaseApiKeyStore: () => mocks.store }));
vi.mock('@/lib/apiKeys/issueApiKey', () => ({ issueApiKey: mocks.issueApiKey }));
vi.mock('@/lib/apiKeys/revokeApiKey', () => ({ revokeApiKey: mocks.revokeApiKey }));
vi.mock('@/lib/errors/safeApiErrorResponse', () => ({ safeApiErrorResponse: () => new Response('err', { status: 500 }) }));

import { GET, POST } from '@/pages/api/api-keys/index';
import { DELETE } from '@/pages/api/api-keys/[id]';

const ADMIN = { id: 'a1', role: 'admin' };
const KEY_ID = '11111111-1111-4111-8111-111111111111';
const ctx = (user: unknown, extra: Record<string, unknown> = {}) => ({ locals: { user }, ...extra }) as never;
const post = (body: unknown) => new Request('http://localhost/api/api-keys', { method: 'POST', body: JSON.stringify(body) });

beforeEach(() => vi.clearAllMocks());

describe('/api/api-keys', () => {
  it('is for admins only', async () => {
    expect((await GET(ctx(null))).status).toBe(401);
    expect((await GET(ctx({ id: 'd1', role: 'developer' }))).status).toBe(403);
    expect((await POST(ctx({ id: 'd1', role: 'developer' }, { request: post({ name: 'x' }) }))).status).toBe(403);
    expect((await DELETE(ctx({ id: 'c1', role: 'client' }, { params: { id: KEY_ID } }))).status).toBe(403);
  });

  it('lists the keys, or answers 500', async () => {
    mocks.store.list.mockResolvedValueOnce([{ id: 'k1' }]);
    expect(await (await GET(ctx(ADMIN))).json()).toEqual([{ id: 'k1' }]);
    mocks.store.list.mockRejectedValueOnce(new Error('down'));
    expect((await GET(ctx(ADMIN))).status).toBe(500);
  });

  it('issues a key named by the admin and answers 201 with the secret', async () => {
    mocks.issueApiKey.mockResolvedValueOnce({ key: { id: 'k1' }, secret: 'qpk_s' });
    const response = await POST(ctx(ADMIN, { request: post({ name: ' ERP ' }) }));
    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ key: { id: 'k1' }, secret: 'qpk_s' });
    expect(mocks.issueApiKey).toHaveBeenCalledWith({ name: 'ERP', actorId: 'a1' }, expect.objectContaining({ store: mocks.store }));
  });

  it('refuses a missing name, and answers 500 when issuing fails', async () => {
    expect((await POST(ctx(ADMIN, { request: post({}) }))).status).toBe(400);
    expect((await POST(ctx(ADMIN, { request: new Request('http://x', { method: 'POST', body: 'nope' }) }))).status).toBe(400);
    mocks.issueApiKey.mockRejectedValueOnce(new Error('down'));
    expect((await POST(ctx(ADMIN, { request: post({ name: 'ERP' }) }))).status).toBe(500);
  });
});

describe('DELETE /api/api-keys/{id}', () => {
  it('revokes a key at the current time', async () => {
    mocks.revokeApiKey.mockResolvedValueOnce({ ok: true, key: { id: KEY_ID } });
    const response = await DELETE(ctx(ADMIN, { params: { id: KEY_ID } }));
    expect(response.status).toBe(200);
    const [input, deps] = mocks.revokeApiKey.mock.calls[0];
    expect(input).toEqual({ id: KEY_ID, actorId: 'a1' });
    expect(deps.now()).toBeInstanceOf(Date);
  });

  it('answers 400 for a bad id, 404 for an unknown key and 500 on failure', async () => {
    expect((await DELETE(ctx(ADMIN, { params: { id: 'nope' } }))).status).toBe(400);
    mocks.revokeApiKey.mockResolvedValueOnce({ ok: false, reason: 'not_found' });
    expect((await DELETE(ctx(ADMIN, { params: { id: KEY_ID } }))).status).toBe(404);
    mocks.revokeApiKey.mockRejectedValueOnce(new Error('down'));
    expect((await DELETE(ctx(ADMIN, { params: { id: KEY_ID } }))).status).toBe(500);
  });
});
