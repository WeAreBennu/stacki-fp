// Unit tests for permissionsService - who can access which form_schemas row

import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  listFormPermissions,
  grantFormAccess,
  revokeFormAccess,
  hasFormAccess,
  ensureFormAccess,
  listAccessibleFormIds,
} from '@/lib/forms/permissionsService';
import type { AuthorizedUser } from '@/lib/auth/requireRole';

const mockSupabase = vi.hoisted(() => ({
  from: vi.fn(),
}));

vi.mock('@/lib/db/supabase', () => ({
  createServerClient: () => mockSupabase,
}));

describe('permissionsService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('listFormPermissions', () => {
    it('returns the granted permissions for a form', async () => {
      const rows = [{ id: 'p1', form_id: 'form-1', user_id: 'user-1', granted_by: 'admin-1', created_at: 't' }];
      mockSupabase.from.mockReturnValue({
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockResolvedValue({ data: rows, error: null }),
        }),
      });

      const result = await listFormPermissions('form-1');

      expect(mockSupabase.from).toHaveBeenCalledWith('form_permissions');
      expect(result).toEqual(rows);
    });

    it('throws when the query fails', async () => {
      mockSupabase.from.mockReturnValue({
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockResolvedValue({ data: null, error: { message: 'boom' } }),
        }),
      });

      await expect(listFormPermissions('form-1')).rejects.toThrow('boom');
    });
  });

  describe('grantFormAccess', () => {
    it('upserts a grant so re-granting an already-granted user is a no-op, not an error', async () => {
      const row = { id: 'p1', form_id: 'form-1', user_id: 'user-1', granted_by: 'admin-1', created_at: 't' };
      const upsertMock = vi.fn().mockReturnValue({
        select: vi.fn().mockReturnValue({
          single: vi.fn().mockResolvedValue({ data: row, error: null }),
        }),
      });
      mockSupabase.from.mockReturnValue({ upsert: upsertMock });

      const result = await grantFormAccess('form-1', 'user-1', 'admin-1');

      expect(upsertMock).toHaveBeenCalledWith(
        { form_id: 'form-1', user_id: 'user-1', granted_by: 'admin-1' },
        { onConflict: 'form_id,user_id' }
      );
      expect(result).toEqual(row);
    });

    it('throws when the grant fails', async () => {
      mockSupabase.from.mockReturnValue({
        upsert: vi.fn().mockReturnValue({
          select: vi.fn().mockReturnValue({
            single: vi.fn().mockResolvedValue({ data: null, error: { message: 'boom' } }),
          }),
        }),
      });

      await expect(grantFormAccess('form-1', 'user-1', 'admin-1')).rejects.toThrow('boom');
    });
  });

  describe('revokeFormAccess', () => {
    it('deletes the grant for the given form and user', async () => {
      const eqUser = vi.fn().mockResolvedValue({ error: null });
      const eqForm = vi.fn().mockReturnValue({ eq: eqUser });
      mockSupabase.from.mockReturnValue({ delete: vi.fn().mockReturnValue({ eq: eqForm }) });

      await revokeFormAccess('form-1', 'user-1');

      expect(eqForm).toHaveBeenCalledWith('form_id', 'form-1');
      expect(eqUser).toHaveBeenCalledWith('user_id', 'user-1');
    });

    it('throws when the delete fails', async () => {
      mockSupabase.from.mockReturnValue({
        delete: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({ eq: vi.fn().mockResolvedValue({ error: { message: 'boom' } }) }),
        }),
      });

      await expect(revokeFormAccess('form-1', 'user-1')).rejects.toThrow('boom');
    });
  });

  describe('hasFormAccess', () => {
    it('returns true when a grant row exists', async () => {
      mockSupabase.from.mockReturnValue({
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              maybeSingle: vi.fn().mockResolvedValue({ data: { id: 'p1' }, error: null }),
            }),
          }),
        }),
      });

      await expect(hasFormAccess('form-1', 'user-1')).resolves.toBe(true);
    });

    it('returns false when no grant row exists', async () => {
      mockSupabase.from.mockReturnValue({
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
            }),
          }),
        }),
      });

      await expect(hasFormAccess('form-1', 'user-1')).resolves.toBe(false);
    });

    it('throws when the query fails', async () => {
      mockSupabase.from.mockReturnValue({
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              maybeSingle: vi.fn().mockResolvedValue({ data: null, error: { message: 'boom' } }),
            }),
          }),
        }),
      });

      await expect(hasFormAccess('form-1', 'user-1')).rejects.toThrow('boom');
    });
  });

  describe('listAccessibleFormIds', () => {
    it('returns the ids of forms a user has been granted', async () => {
      mockSupabase.from.mockReturnValue({
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockResolvedValue({
            data: [{ form_id: 'form-1' }, { form_id: 'form-2' }],
            error: null,
          }),
        }),
      });

      await expect(listAccessibleFormIds('user-1')).resolves.toEqual(['form-1', 'form-2']);
    });

    it('throws when the query fails', async () => {
      mockSupabase.from.mockReturnValue({
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockResolvedValue({ data: null, error: { message: 'boom' } }),
        }),
      });

      await expect(listAccessibleFormIds('user-1')).rejects.toThrow('boom');
    });
  });

  describe('ensureFormAccess', () => {
    const client: AuthorizedUser = { id: 'user-1', email: 'a@b.com', role: 'client', profileComplete: true, mustChangePassword: false };
    const admin: AuthorizedUser = { id: 'admin-1', email: 'admin@b.com', role: 'admin', profileComplete: true, mustChangePassword: false };
    const developer: AuthorizedUser = { id: 'dev-1', email: 'dev@b.com', role: 'developer', profileComplete: true, mustChangePassword: false };

    it('returns null (allowed) for admin without checking form_permissions', async () => {
      const result = await ensureFormAccess('form-1', admin);

      expect(result).toBeNull();
      expect(mockSupabase.from).not.toHaveBeenCalled();
    });

    it('returns null (allowed) for developer without checking form_permissions', async () => {
      const result = await ensureFormAccess('form-1', developer);

      expect(result).toBeNull();
      expect(mockSupabase.from).not.toHaveBeenCalled();
    });

    it('returns null (allowed) for a client with a grant', async () => {
      mockSupabase.from.mockReturnValue({
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              maybeSingle: vi.fn().mockResolvedValue({ data: { id: 'p1' }, error: null }),
            }),
          }),
        }),
      });

      const result = await ensureFormAccess('form-1', client);

      expect(result).toBeNull();
    });

    it('returns a 403 Response for a client with no grant', async () => {
      mockSupabase.from.mockReturnValue({
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
            }),
          }),
        }),
      });

      const result = await ensureFormAccess('form-1', client);

      expect(result).toBeInstanceOf(Response);
      expect((result as Response).status).toBe(403);
    });
  });
});
