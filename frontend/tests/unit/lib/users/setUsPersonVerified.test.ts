import { describe, it, expect, vi, beforeEach } from 'vitest';

const { from, createAuditLogEntry } = vi.hoisted(() => ({ from: vi.fn(), createAuditLogEntry: vi.fn() }));
vi.mock('@/lib/db/supabase', () => ({ createServerClient: () => ({ from }) }));
vi.mock('@/lib/audit/auditService', () => ({ createAuditLogEntry }));

import { setUsPersonVerified } from '@/lib/users/setUsPersonVerified';

function builder(result: unknown) {
  const b: Record<string, unknown> = {};
  for (const m of ['select', 'update', 'eq']) b[m] = vi.fn(() => b);
  b.single = vi.fn(async () => result);
  return b as Record<string, ReturnType<typeof vi.fn>>;
}

const FIELDS = 'id, us_person_verified, us_person_verified_by, us_person_verified_at';
const before = { id: 'u2', us_person_verified: false, us_person_verified_by: null, us_person_verified_at: null };

describe('setUsPersonVerified', () => {
  beforeEach(() => vi.clearAllMocks());

  it('verifies a user, recording who verified them and when, and audits it', async () => {
    const after = { ...before, us_person_verified: true, us_person_verified_by: 'admin-1', us_person_verified_at: 't' };
    const read = builder({ data: before, error: null });
    const write = builder({ data: after, error: null });
    from.mockReturnValueOnce(read).mockReturnValueOnce(write);

    expect(await setUsPersonVerified('u2', true, 'admin-1')).toEqual(after);
    expect(read.select).toHaveBeenCalledWith(FIELDS);
    expect(write.update).toHaveBeenCalledWith({
      us_person_verified: true,
      us_person_verified_by: 'admin-1',
      us_person_verified_at: expect.any(String),
    });
    expect(write.eq).toHaveBeenCalledWith('id', 'u2');
    expect(createAuditLogEntry).toHaveBeenCalledWith({
      user_id: 'admin-1', action: 'UPDATE', resource_type: 'user', resource_id: 'u2', old_data: before, new_data: after,
    });
  });

  it('clears who and when on revocation', async () => {
    from.mockReturnValueOnce(builder({ data: before, error: null })).mockReturnValueOnce(builder({ data: before, error: null }));
    await setUsPersonVerified('u2', false, 'admin-1');
    expect(from.mock.results[1].value.update).toHaveBeenCalledWith({
      us_person_verified: false, us_person_verified_by: null, us_person_verified_at: null,
    });
  });

  it('reports a missing user', async () => {
    from.mockReturnValueOnce(builder({ data: null, error: { code: 'PGRST116', message: 'none' } }));
    await expect(setUsPersonVerified('u2', true, 'admin-1')).rejects.toThrow('User not found');
  });

  it('throws on read and write failures without auditing', async () => {
    from.mockReturnValueOnce(builder({ data: null, error: { code: 'XX', message: 'down' } }));
    await expect(setUsPersonVerified('u2', true, 'a')).rejects.toThrow('Failed to load user: down');
    from.mockReturnValueOnce(builder({ data: before, error: null })).mockReturnValueOnce(builder({ data: null, error: { message: 'guard' } }));
    await expect(setUsPersonVerified('u2', true, 'a')).rejects.toThrow('Failed to update US person status: guard');
    expect(createAuditLogEntry).not.toHaveBeenCalled();
  });
});
