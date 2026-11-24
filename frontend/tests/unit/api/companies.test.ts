// /api/companies* (#198): staff read, only admins write.
import { beforeEach, describe, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => ({
  listCompanies: vi.fn(),
  activeCompanyOptions: vi.fn(),
  createCompany: vi.fn(),
  editCompany: vi.fn(),
  removeCompany: vi.fn(),
}));
vi.mock('@sentry/astro', () => ({ captureException: vi.fn() }));
vi.mock('@/lib/db/supabase', () => ({ createServerClient: () => ({ service: true }) }));
vi.mock('@/lib/companies/companyQueries', () => ({ listCompanies: m.listCompanies, activeCompanyOptions: m.activeCompanyOptions }));
vi.mock('@/lib/companies/createCompany', () => ({ createCompany: m.createCompany }));
vi.mock('@/lib/companies/editCompany', () => ({ editCompany: m.editCompany }));
vi.mock('@/lib/companies/removeCompany', () => ({ removeCompany: m.removeCompany }));
vi.mock('@/lib/companies/supabaseCompanyStore', () => ({ supabaseCompanyStore: () => ({ store: true }) }));

import { GET, POST } from '@/pages/api/companies/index';
import { DELETE, PATCH } from '@/pages/api/companies/[id]';

const ID = '3f1f8e8e-1a2b-4c3d-9e8f-0a1b2c3d4e5f';
const admin = { id: 'a1', role: 'admin' };
const developer = { id: 'd1', role: 'developer' };
const client = { id: 'u1', role: 'client' };

const ctx = (user: unknown, { body, id = ID, query = '' }: { body?: unknown; id?: string; query?: string } = {}) =>
  ({
    locals: { user },
    params: { id },
    url: new URL(`http://localhost/api/companies${query}`),
    request: new Request('http://localhost/api/companies', { method: 'POST', body: body === undefined ? 'nope' : JSON.stringify(body) }),
  }) as any;

beforeEach(() => vi.clearAllMocks());

describe('GET /api/companies', () => {
  it('is for staff only', async () => {
    expect((await GET(ctx(null))).status).toBe(401);
    expect((await GET(ctx(client))).status).toBe(403);
  });

  it('lists every company, or only the active ones for a picker', async () => {
    m.listCompanies.mockResolvedValue([{ id: 'c1' }]);
    m.activeCompanyOptions.mockResolvedValue([{ id: 'c2' }]);
    expect(await (await GET(ctx(developer))).json()).toEqual([{ id: 'c1' }]);
    expect(await (await GET(ctx(admin, { query: '?active=true' }))).json()).toEqual([{ id: 'c2' }]);
  });

  it('answers a safe 500 when the read fails', async () => {
    m.listCompanies.mockRejectedValue(new Error('db down'));
    expect((await GET(ctx(admin))).status).toBe(500);
  });
});

describe('POST /api/companies', () => {
  it('is for admins only', async () => {
    expect((await POST(ctx(developer, { body: { name: 'Acme' } }))).status).toBe(403);
    expect(m.createCompany).not.toHaveBeenCalled();
  });

  it('validates the body', async () => {
    expect((await POST(ctx(admin))).status).toBe(400);
    expect((await POST(ctx(admin, { body: { name: ' ' } }))).status).toBe(400);
  });

  it('adds the company as the admin', async () => {
    m.createCompany.mockResolvedValue({ ok: true, company: { id: 'c1' } });
    const response = await POST(ctx(admin, { body: { name: ' Acme ' } }));
    expect(response.status).toBe(201);
    expect(m.createCompany).toHaveBeenCalledWith({ input: { name: 'Acme' }, actorId: 'a1' }, { store: true });
    m.createCompany.mockRejectedValue(new Error('down'));
    expect((await POST(ctx(admin, { body: { name: 'Acme' } }))).status).toBe(500);
  });
});

describe('PATCH and DELETE /api/companies/[id]', () => {
  it('are for admins only, with a valid id', async () => {
    expect((await PATCH(ctx(developer, { body: { name: 'X' } }))).status).toBe(403);
    expect((await DELETE(ctx(developer))).status).toBe(403);
    expect((await PATCH(ctx(admin, { id: 'acme', body: { name: 'X' } }))).status).toBe(400);
    expect((await DELETE(ctx(admin, { id: 'acme' }))).status).toBe(400);
  });

  it('validates and applies a change', async () => {
    expect((await PATCH(ctx(admin, { body: {} }))).status).toBe(400);
    m.editCompany.mockResolvedValue({ ok: true, company: { id: ID } });
    expect((await PATCH(ctx(admin, { body: { is_active: false } }))).status).toBe(200);
    expect(m.editCompany).toHaveBeenCalledWith({ companyId: ID, input: { is_active: false }, actorId: 'a1' }, { store: true });
    m.editCompany.mockRejectedValue(new Error('down'));
    expect((await PATCH(ctx(admin, { body: { is_active: false } }))).status).toBe(500);
  });

  it('deletes, or says why not', async () => {
    m.removeCompany.mockResolvedValue({ ok: true });
    expect((await DELETE(ctx(admin))).status).toBe(204);
    m.removeCompany.mockResolvedValue({ ok: false, reason: 'in_use', usage: { users: 1, submissions: 0 } });
    expect((await DELETE(ctx(admin))).status).toBe(409);
    m.removeCompany.mockRejectedValue(new Error('down'));
    expect((await DELETE(ctx(admin))).status).toBe(500);
  });
});
