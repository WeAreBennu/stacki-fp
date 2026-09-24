import { describe, it, expect, vi, beforeEach } from 'vitest';

const { getOwnAccount, updateOwnAccount } = vi.hoisted(() => ({ getOwnAccount: vi.fn(), updateOwnAccount: vi.fn() }));
vi.mock('@/lib/users/updateOwnAccount', () => ({ getOwnAccount, updateOwnAccount }));

import { GET, PUT } from '@/pages/api/profile';

const client = { id: 'u1', email: 'c@example.com', role: 'client', profileComplete: false };
const account = { first_name: 'Ada', last_name: 'Lovelace', company_name: 'Acme', job_title: null };

const ctx = (user: unknown, body?: unknown) =>
  ({
    locals: { user },
    request: new Request('http://localhost/api/profile', {
      method: 'PUT',
      body: typeof body === 'string' ? body : JSON.stringify(body),
    }),
  }) as any;

describe('GET /api/profile', () => {
  beforeEach(() => vi.clearAllMocks());

  it('returns 401 when signed out', async () => {
    expect((await GET(ctx(null))).status).toBe(401);
  });

  it('returns the caller\'s own account fields with email and completion state', async () => {
    getOwnAccount.mockResolvedValue({ ...account, first_name: null });
    const response = await GET(ctx(client));
    expect(getOwnAccount).toHaveBeenCalledWith('u1');
    expect(await response.json()).toEqual({ email: 'c@example.com', ...account, first_name: null, profileComplete: false });
  });

  it('returns 500 without leaking the error when the read fails', async () => {
    getOwnAccount.mockRejectedValue(new Error('db down: secret detail'));
    const response = await GET(ctx(client));
    expect(response.status).toBe(500);
    expect(await response.text()).not.toContain('secret');
  });
});

describe('PUT /api/profile', () => {
  beforeEach(() => vi.clearAllMocks());

  it('returns 401 when signed out', async () => {
    expect((await PUT(ctx(null, account))).status).toBe(401);
    expect(updateOwnAccount).not.toHaveBeenCalled();
  });

  it('rejects invalid JSON with 400', async () => {
    expect((await PUT(ctx(client, '{not json'))).status).toBe(400);
  });

  it('rejects invalid input with field-level details', async () => {
    const response = await PUT(ctx(client, { ...account, first_name: '' }));
    expect(response.status).toBe(400);
    expect((await response.json()).details).toEqual({ first_name: 'First name is required' });
    expect(updateOwnAccount).not.toHaveBeenCalled();
  });

  it('rejects attempts to set admin-managed fields', async () => {
    expect((await PUT(ctx(client, { ...account, role: 'admin' }))).status).toBe(400);
    expect(updateOwnAccount).not.toHaveBeenCalled();
  });

  it('saves the validated fields for the caller only and reports completion', async () => {
    updateOwnAccount.mockResolvedValue(account);
    const response = await PUT(ctx(client, { ...account, first_name: '  Ada ' }));
    expect(response.status).toBe(200);
    expect(updateOwnAccount).toHaveBeenCalledWith('u1', account);
    expect(await response.json()).toEqual({ ...account, profileComplete: true });
  });

  it('returns 500 without leaking the error when saving fails', async () => {
    updateOwnAccount.mockRejectedValue(new Error('constraint: secret detail'));
    const response = await PUT(ctx(client, account));
    expect(response.status).toBe(500);
    expect(await response.text()).not.toContain('secret');
  });
});
