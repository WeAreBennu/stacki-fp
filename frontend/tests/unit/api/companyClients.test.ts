// /api/companies/<id>/clients* (#199): admins list, link, move and remove a
// company's clients.
import { beforeEach, describe, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => ({ companyMembers: vi.fn(), assignClient: vi.fn(), unlinkClient: vi.fn() }));
vi.mock('@sentry/astro', () => ({ captureException: vi.fn() }));
vi.mock('@/lib/db/supabase', () => ({ createServerClient: () => ({ service: true }) }));
vi.mock('@/lib/users/editUserDeps', () => ({ editUserDeps: () => ({ deps: true }) }));
vi.mock('@/lib/companies/clients/companyMembers', () => ({ companyMembers: m.companyMembers }));
vi.mock('@/lib/companies/clients/assignClient', () => ({ assignClient: m.assignClient }));
vi.mock('@/lib/companies/clients/unlinkClient', () => ({ unlinkClient: m.unlinkClient }));

import { GET } from '@/pages/api/companies/[id]/clients';
import { DELETE, PUT } from '@/pages/api/companies/[id]/clients/[userId]';

const CO = '3f1f8e8e-1a2b-4c3d-9e8f-0a1b2c3d4e5f';
const USER = '9a1f8e8e-1a2b-4c3d-9e8f-0a1b2c3d4e5f';
const admin = { id: 'a1', role: 'admin' };
const developer = { id: 'd1', role: 'developer' };

const ctx = (user: unknown, params: Record<string, string> = { id: CO, userId: USER }) => ({ locals: { user }, params }) as any;

beforeEach(() => vi.clearAllMocks());

describe('GET /api/companies/<id>/clients', () => {
  it('is for admins only and checks the id', async () => {
    expect((await GET(ctx(null))).status).toBe(401);
    expect((await GET(ctx(developer))).status).toBe(403);
    expect((await GET(ctx(admin, { id: 'nope' }))).status).toBe(400);
    expect(m.companyMembers).not.toHaveBeenCalled();
  });

  it('lists the company users, or answers a safe 500', async () => {
    m.companyMembers.mockResolvedValueOnce([{ id: USER }]);
    const response = await GET(ctx(admin));
    expect(await response.json()).toEqual([{ id: USER }]);
    expect(m.companyMembers).toHaveBeenCalledWith({ service: true }, CO);
    m.companyMembers.mockRejectedValueOnce(new Error('down'));
    expect((await GET(ctx(admin))).status).toBe(500);
  });
});

describe('PUT and DELETE /api/companies/<id>/clients/<userId>', () => {
  it('are for admins only and check both ids', async () => {
    expect((await PUT(ctx(developer))).status).toBe(403);
    expect((await DELETE(ctx(null))).status).toBe(401);
    expect((await PUT(ctx(admin, { id: CO, userId: 'x' }))).status).toBe(400);
    expect((await DELETE(ctx(admin, { id: 'x', userId: USER }))).status).toBe(400);
    expect(m.assignClient).not.toHaveBeenCalled();
    expect(m.unlinkClient).not.toHaveBeenCalled();
  });

  it('links or moves the client to the company as the admin', async () => {
    m.assignClient.mockResolvedValueOnce({ ok: true, user: { id: USER } });
    const response = await PUT(ctx(admin));
    expect(response.status).toBe(200);
    expect(m.assignClient).toHaveBeenCalledWith({ companyId: CO, userId: USER, actorId: 'a1' }, { deps: true });
    m.assignClient.mockResolvedValueOnce({ ok: false, reason: 'not_client' });
    expect((await PUT(ctx(admin))).status).toBe(400);
    m.assignClient.mockRejectedValueOnce(new Error('down'));
    expect((await PUT(ctx(admin))).status).toBe(500);
  });

  it('removes the client from the company as the admin', async () => {
    m.unlinkClient.mockResolvedValueOnce({ ok: true, user: { id: USER } });
    expect((await DELETE(ctx(admin))).status).toBe(200);
    expect(m.unlinkClient).toHaveBeenCalledWith({ companyId: CO, userId: USER, actorId: 'a1' }, { deps: true });
    m.unlinkClient.mockResolvedValueOnce({ ok: false, reason: 'not_member' });
    expect((await DELETE(ctx(admin))).status).toBe(404);
    m.unlinkClient.mockRejectedValueOnce(new Error('down'));
    expect((await DELETE(ctx(admin))).status).toBe(500);
  });
});
