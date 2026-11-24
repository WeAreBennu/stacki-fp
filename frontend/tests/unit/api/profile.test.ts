import { describe, it, expect, vi, beforeEach } from 'vitest';

const { getOwnAccount, updateOwnAccount, changeOwnPassword, requestAccessToken } = vi.hoisted(() => ({
  requestAccessToken: vi.fn(),
  getOwnAccount: vi.fn(),
  updateOwnAccount: vi.fn(),
  changeOwnPassword: vi.fn(),
}));
vi.mock('@/lib/users/updateOwnAccount', () => ({ getOwnAccount, updateOwnAccount }));
vi.mock('@/lib/auth/sessionClient', () => ({ requestAccessToken }));
const { userCompany } = vi.hoisted(() => ({ userCompany: vi.fn() }));
vi.mock('@/lib/companies/companyQueries', () => ({ userCompany }));
vi.mock('@/lib/db/supabase', () => ({ createServerClient: () => ({ service: true }) }));
vi.mock('@/lib/users/ownPassword', async (original) => ({
  ...(await original<object>()),
  changeOwnPassword,
  ownPasswordDeps: { marker: 'real deps' },
}));

import { GET, PUT } from '@/pages/api/profile';

const client = { id: 'u1', email: 'c@example.com', role: 'client', profileComplete: false, mustChangePassword: false };
const flagged = { ...client, mustChangePassword: true };
const NEW_PASSWORD = 'Brand-New-Pass1';
const account = { first_name: 'Ada', last_name: 'Lovelace', job_title: null };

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

  it('returns the caller\'s own account fields with email, company and completion state', async () => {
    getOwnAccount.mockResolvedValue({ ...account, first_name: null });
    userCompany.mockResolvedValue({ name: 'Acme' });
    const response = await GET(ctx(client));
    expect(getOwnAccount).toHaveBeenCalledWith('u1');
    expect(userCompany).toHaveBeenCalledWith({ service: true }, 'u1');
    expect(await response.json()).toEqual({
      email: 'c@example.com',
      ...account,
      company: 'Acme',
      first_name: null,
      profileComplete: false,
      mustChangePassword: false,
    });
  });

  it('returns a null company for a user without one', async () => {
    getOwnAccount.mockResolvedValue(account);
    userCompany.mockResolvedValue(null);
    expect((await (await GET(ctx(client))).json()).company).toBeNull();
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

  it('rejects an email change from My account: email is admin-managed', async () => {
    const staff = { ...client, role: 'developer', profileComplete: true };
    const response = await PUT(ctx(staff, { ...account, email: 'new@example.com' }));
    expect(response.status).toBe(400);
    expect(updateOwnAccount).not.toHaveBeenCalled();
  });

  it('saves the validated fields for the caller only and reports completion', async () => {
    updateOwnAccount.mockResolvedValue(account);
    const response = await PUT(ctx(client, { ...account, first_name: '  Ada ' }));
    expect(response.status).toBe(200);
    expect(updateOwnAccount).toHaveBeenCalledWith('u1', account);
    expect(await response.json()).toEqual({ ...account, profileComplete: true, home: '/forms' });
    expect(changeOwnPassword).not.toHaveBeenCalled();
  });

  it('refuses a new password when no admin set a temporary one', async () => {
    const response = await PUT(ctx(client, { ...account, new_password: NEW_PASSWORD }));
    expect(response.status).toBe(400);
    expect((await response.json()).details.new_password).toMatch(/after an admin sets a temporary one/);
    expect(updateOwnAccount).not.toHaveBeenCalled();
  });

  it('requires a strong new password after an admin set one, reported with the field errors', async () => {
    const response = await PUT(ctx(flagged, { ...account, first_name: '', new_password: 'weak' }));
    expect(response.status).toBe(400);
    const { details } = await response.json();
    expect(details).toMatchObject({ first_name: expect.any(String), new_password: 'Password must be at least 12 characters' });
    expect(changeOwnPassword).not.toHaveBeenCalled();
  });

  it('needs the caller\'s own session token to change the password', async () => {
    requestAccessToken.mockResolvedValue(null);
    const response = await PUT(ctx(flagged, { ...account, new_password: NEW_PASSWORD }));
    expect(response.status).toBe(401);
    expect(changeOwnPassword).not.toHaveBeenCalled();
  });

  it('sets the new password, then saves the account and sends staff to their home', async () => {
    requestAccessToken.mockResolvedValue('user-jwt');
    changeOwnPassword.mockResolvedValue({ ok: true });
    updateOwnAccount.mockResolvedValue(account);
    const staff = { ...flagged, role: 'admin', email: 'a@qp.local' };

    const response = await PUT(ctx(staff, { ...account, new_password: NEW_PASSWORD }));

    expect(response.status).toBe(200);
    expect(changeOwnPassword).toHaveBeenCalledWith(
      { userId: 'u1', email: 'a@qp.local', password: NEW_PASSWORD, accessToken: 'user-jwt' },
      { marker: 'real deps' }
    );
    expect(updateOwnAccount).toHaveBeenCalledWith('u1', account);
    expect((await response.json()).home).toBe('/admin/users');
  });

  it('refuses the temporary password as the new one and saves nothing', async () => {
    requestAccessToken.mockResolvedValue('user-jwt');
    changeOwnPassword.mockResolvedValue({ ok: false, message: 'Choose a password different from the temporary one' });

    const response = await PUT(ctx(flagged, { ...account, new_password: NEW_PASSWORD }));

    expect(response.status).toBe(400);
    expect((await response.json()).details).toEqual({ new_password: 'Choose a password different from the temporary one' });
    expect(updateOwnAccount).not.toHaveBeenCalled();
  });

  it('treats a null body as empty fields', async () => {
    const response = await PUT(ctx(client, 'null'));
    expect(response.status).toBe(400);
  });

  it('returns 500 without leaking the error when saving fails', async () => {
    updateOwnAccount.mockRejectedValue(new Error('constraint: secret detail'));
    const response = await PUT(ctx(client, account));
    expect(response.status).toBe(500);
    expect(await response.text()).not.toContain('secret');
  });
});
