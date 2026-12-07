import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  createServerClient: vi.fn(() => ({ client: true })),
  requireApiKey: vi.fn(),
  supabaseApiKeyStore: vi.fn(() => ({ store: true })),
  internalError: vi.fn(() => new Response('boom', { status: 500 })),
}));
vi.mock('@/lib/db/supabase', () => ({ createServerClient: mocks.createServerClient }));
vi.mock('@/lib/apiKeys/requireApiKey', () => ({ requireApiKey: mocks.requireApiKey }));
vi.mock('@/lib/apiKeys/supabaseApiKeyStore', () => ({ supabaseApiKeyStore: mocks.supabaseApiKeyStore }));
vi.mock('@/lib/publicApi/responses', () => ({ internalError: mocks.internalError }));

import { withApiKey } from '@/lib/publicApi/withApiKey';

const context = { request: new Request('http://localhost/api/v1/submissions') } as never;
const caller = { keyId: 'k1', name: 'ERP' };

beforeEach(() => vi.clearAllMocks());

describe('withApiKey', () => {
  it('runs the handler with the service client once the key is accepted', async () => {
    mocks.requireApiKey.mockResolvedValue(caller);
    const handler = vi.fn(async () => new Response('ok'));
    const response = await withApiKey(handler)(context);
    expect(await response.text()).toBe('ok');
    expect(handler).toHaveBeenCalledWith(context, { client: true }, caller);
    const [, deps] = mocks.requireApiKey.mock.calls[0];
    expect(deps.store).toEqual({ store: true });
    expect(deps.now()).toBeInstanceOf(Date);
  });

  it('answers the guard refusal without running the handler', async () => {
    mocks.requireApiKey.mockResolvedValue(new Response('no', { status: 401 }));
    const handler = vi.fn();
    expect((await withApiKey(handler)(context)).status).toBe(401);
    expect(handler).not.toHaveBeenCalled();
  });

  it('turns a thrown error into the 500 envelope', async () => {
    mocks.requireApiKey.mockResolvedValue(caller);
    const error = new Error('down');
    const response = await withApiKey(async () => {
      throw error;
    })(context);
    expect(response.status).toBe(500);
    expect(mocks.internalError).toHaveBeenCalledWith(error);
  });
});
