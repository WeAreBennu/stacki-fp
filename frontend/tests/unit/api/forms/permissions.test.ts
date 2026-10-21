import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@/lib/forms/formService', () => ({
  getFormSchema: vi.fn(),
}));

vi.mock('@/lib/forms/permissionsService', () => ({
  listFormPermissions: vi.fn(),
  grantFormAccess: vi.fn(),
  revokeFormAccess: vi.fn(),
}));

import { GET, POST, DELETE } from '@/pages/api/forms/[id]/permissions';
import { listFormPermissions, grantFormAccess, revokeFormAccess } from '@/lib/forms/permissionsService';
import { getFormSchema } from '@/lib/forms/formService';

// Every route first confirms the form exists and is not a module.
vi.mocked(getFormSchema).mockResolvedValue({ id: 'form-1', kind: 'form' } as any);

function ctx(user: any, body?: any) {
  return {
    locals: { user },
    params: { id: 'form-1' },
    request: body !== undefined ? { json: async () => body } : undefined,
  } as any;
}

describe('GET /api/forms/[id]/permissions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns 401/403 for a client (not admin/developer)', async () => {
    const response = await GET(ctx({ id: 'u1', role: 'client' }));
    expect([401, 403]).toContain(response.status);
    expect(listFormPermissions).not.toHaveBeenCalled();
  });

  it('returns the granted permissions for admin/developer', async () => {
    const rows = [{ id: 'p1', form_id: 'form-1', user_id: 'user-1', granted_by: 'admin-1', created_at: 't' }];
    vi.mocked(listFormPermissions).mockResolvedValue(rows as any);

    const response = await GET(ctx({ id: 'admin-1', role: 'developer' }));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.permissions).toEqual(rows);
  });
});

describe('POST /api/forms/[id]/permissions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns 401/403 for a client', async () => {
    const response = await POST(ctx({ id: 'u1', role: 'client' }, { user_id: 'user-1' }));
    expect([401, 403]).toContain(response.status);
    expect(grantFormAccess).not.toHaveBeenCalled();
  });

  it('returns 400 for invalid input', async () => {
    const response = await POST(ctx({ id: 'admin-1', role: 'admin' }, {}));
    expect(response.status).toBe(400);
    expect(grantFormAccess).not.toHaveBeenCalled();
  });

  it('grants access, recording who granted it', async () => {
    const granted = { id: 'p1', form_id: 'form-1', user_id: 'user-1', granted_by: 'admin-1', created_at: 't' };
    vi.mocked(grantFormAccess).mockResolvedValue(granted as any);

    const response = await POST(ctx({ id: 'admin-1', role: 'admin' }, { user_id: 'user-1' }));
    const body = await response.json();

    expect(response.status).toBe(201);
    expect(grantFormAccess).toHaveBeenCalledWith('form-1', 'user-1', 'admin-1');
    expect(body).toEqual(granted);
  });
});

describe('DELETE /api/forms/[id]/permissions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns 401/403 for a client', async () => {
    const response = await DELETE(ctx({ id: 'u1', role: 'client' }, { user_id: 'user-1' }));
    expect([401, 403]).toContain(response.status);
    expect(revokeFormAccess).not.toHaveBeenCalled();
  });

  it('revokes access for admin/developer', async () => {
    const response = await DELETE(ctx({ id: 'admin-1', role: 'developer' }, { user_id: 'user-1' }));

    expect(response.status).toBe(204);
    expect(revokeFormAccess).toHaveBeenCalledWith('form-1', 'user-1');
  });

  it('returns 404 for a module, so its permissions are never listed, granted or revoked', async () => {
    const moduleCtx = (user: any, body?: any) => ctx(user, body);
    const admin = { id: 'admin-1', role: 'admin' };
    const body = { user_id: 'user-1' };

    vi.mocked(getFormSchema).mockResolvedValueOnce({ id: 'form-1', kind: 'module' } as any);
    expect((await GET(moduleCtx(admin))).status).toBe(404);

    vi.mocked(getFormSchema).mockResolvedValueOnce({ id: 'form-1', kind: 'module' } as any);
    expect((await POST(moduleCtx(admin, body))).status).toBe(404);

    vi.mocked(getFormSchema).mockResolvedValueOnce({ id: 'form-1', kind: 'module' } as any);
    expect((await DELETE(moduleCtx(admin, body))).status).toBe(404);

    expect(listFormPermissions).not.toHaveBeenCalled();
    expect(grantFormAccess).not.toHaveBeenCalled();
    expect(revokeFormAccess).not.toHaveBeenCalled();
  });

  it('returns 404 when the form does not exist', async () => {
    vi.mocked(getFormSchema).mockResolvedValueOnce(null);
    expect((await GET(ctx({ id: 'admin-1', role: 'admin' }))).status).toBe(404);
  });
});
