import { describe, it, expect, vi } from 'vitest';

vi.mock('@/lib/auth/clientSignInModeStore', () => ({ getClientSignInMode: async () => 'email_link' }));
vi.mock('@/lib/users/userService', () => ({
  listUsers: vi.fn(),
  createUser: vi.fn(),
}));

vi.mock('@/lib/db/supabase', () => ({ createServerClient: vi.fn(() => ({})) }));
vi.mock('@/lib/companies/companyQueries', () => ({ companyAssignable: vi.fn(async () => true) }));

import { GET, POST } from '@/pages/api/users/index';
import { companyAssignable } from '@/lib/companies/companyQueries';

const COMPANY = '3f1f8e8e-1a2b-4c3d-9e8f-0a1b2c3d4e5f';
import { listUsers, createUser } from '@/lib/users/userService';

function ctx(user: any, body?: any) {
  return {
    locals: { user },
    request: { url: 'http://localhost:4321/api/users', json: async () => body },
  } as any;
}

describe('GET /api/users', () => {
  it('returns 401 when unauthenticated', async () => {
    const response = await GET(ctx(null));
    expect(response.status).toBe(401);
  });

  it('returns 403 for a client role', async () => {
    const response = await GET(ctx({ id: '1', email: 'a@b.com', role: 'client' }));
    expect(response.status).toBe(403);
  });

  it('returns the user list for an admin', async () => {
    vi.mocked(listUsers).mockResolvedValue([{ id: '1' }] as any);
    const response = await GET(ctx({ id: '1', email: 'a@b.com', role: 'admin' }));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual([{ id: '1' }]);
  });
});

describe('POST /api/users', () => {
  it('returns 401 when unauthenticated', async () => {
    const response = await POST(ctx(null, {}));
    expect(response.status).toBe(401);
  });

  it('returns 403 for a client role', async () => {
    const response = await POST(ctx({ id: '1', email: 'a@b.com', role: 'client' }, {}));
    expect(response.status).toBe(403);
  });

  it('returns 403 for a developer: only admins manage users', async () => {
    vi.mocked(createUser).mockClear();
    const response = await POST(ctx({ id: '1', email: 'a@b.com', role: 'developer' }, { email: 'new@example.com', role: 'client' }));
    expect(response.status).toBe(403);
    expect(createUser).not.toHaveBeenCalled();
  });

  it('creates a user for an admin', async () => {
    vi.mocked(createUser).mockResolvedValue({ id: '2' } as any);
    const response = await POST(
      ctx({ id: '1', email: 'a@b.com', role: 'admin' }, {
        email: 'new@example.com',
        role: 'client',
        company_id: COMPANY,
      })
    );
    expect(response.status).toBe(201);
    expect(companyAssignable).toHaveBeenCalledWith({}, COMPANY);
    expect(createUser).toHaveBeenCalledWith(
      { email: 'new@example.com', role: 'client', company_id: COMPANY },
      { mode: 'email_link', inviteRedirectTo: 'http://localhost:4321/auth/confirm', actorId: '1' }
    );
  });

  it('returns 400 naming the company when it is deactivated or gone', async () => {
    vi.mocked(createUser).mockClear();
    vi.mocked(companyAssignable).mockResolvedValueOnce(false);
    const response = await POST(
      ctx({ id: '1', email: 'a@b.com', role: 'admin' }, { email: 'new@example.com', role: 'client', company_id: COMPANY })
    );
    expect(response.status).toBe(400);
    expect((await response.json()).details[0].path).toEqual(['company_id']);
    expect(createUser).not.toHaveBeenCalled();
  });

  it('returns 400 when a password is sent for a client', async () => {
    const response = await POST(
      ctx({ id: '1', email: 'a@b.com', role: 'admin' }, {
        email: 'new@example.com',
        password: 'Password123!',
        role: 'client',
      })
    );
    expect(response.status).toBe(400);
  });
});
