// Unit tests for auditService.createAuditLogEntry - previously the only
// audit_log code in the app was read-only (listAuditLogs/getAuditLog);
// nothing ever wrote an entry, so the viewer built for it had nothing real
// to show.

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { createAuditLogEntry } from '@/lib/audit/auditService';

const mockSupabase = vi.hoisted(() => ({
  from: vi.fn(),
}));

vi.mock('@/lib/db/supabase', () => ({
  createServerClient: () => mockSupabase,
}));

describe('createAuditLogEntry', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('inserts an audit_log row with the given fields', async () => {
    const insertMock = vi.fn().mockResolvedValue({ error: null });
    mockSupabase.from.mockReturnValue({ insert: insertMock });

    await createAuditLogEntry({
      user_id: 'admin-1',
      action: 'UPDATE',
      resource_type: 'submission',
      resource_id: 'sub-1',
      old_data: { status: 'draft' },
      new_data: { status: 'submitted' },
    });

    expect(mockSupabase.from).toHaveBeenCalledWith('audit_log');
    expect(insertMock).toHaveBeenCalledWith({
      user_id: 'admin-1',
      action: 'UPDATE',
      resource_type: 'submission',
      resource_id: 'sub-1',
      old_data: { status: 'draft' },
      new_data: { status: 'submitted' },
    });
  });

  it('throws when the insert fails', async () => {
    mockSupabase.from.mockReturnValue({
      insert: vi.fn().mockResolvedValue({ error: { message: 'boom' } }),
    });

    await expect(
      createAuditLogEntry({
        user_id: 'admin-1',
        action: 'INSERT',
        resource_type: 'submission',
        resource_id: 'sub-1',
      })
    ).rejects.toThrow('boom');
  });
});
