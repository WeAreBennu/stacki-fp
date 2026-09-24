import { describe, it, expect, vi, beforeEach } from 'vitest';

const { from, createAuditLogEntry } = vi.hoisted(() => ({ from: vi.fn(), createAuditLogEntry: vi.fn() }));
vi.mock('@/lib/db/supabase', () => ({ createServerClient: () => ({ from }) }));
vi.mock('@/lib/audit/auditService', () => ({ createAuditLogEntry }));

import { getOwnAccount, updateOwnAccount } from '@/lib/users/updateOwnAccount';

const before = { first_name: null, last_name: null, company_name: 'Acme', job_title: null };
const input = { first_name: 'Ada', last_name: 'Lovelace', company_name: 'Acme Ltd', job_title: 'Engineer' };

// Minimal PostgREST builder: every chain method returns itself, single() resolves.
function builder(result: unknown) {
  const b: Record<string, unknown> = {};
  for (const m of ['select', 'update', 'eq']) b[m] = vi.fn(() => b);
  b.single = vi.fn(async () => result);
  return b as Record<string, ReturnType<typeof vi.fn>>;
}

describe('getOwnAccount', () => {
  beforeEach(() => vi.clearAllMocks());

  it('reads only the account fields for the given user', async () => {
    const read = builder({ data: before, error: null });
    from.mockReturnValue(read);
    expect(await getOwnAccount('u1')).toEqual(before);
    expect(from).toHaveBeenCalledWith('profiles');
    expect(read.select).toHaveBeenCalledWith('first_name, last_name, company_name, job_title');
    expect(read.eq).toHaveBeenCalledWith('id', 'u1');
  });

  it('throws when the read fails', async () => {
    from.mockReturnValue(builder({ data: null, error: { message: 'boom' } }));
    await expect(getOwnAccount('u1')).rejects.toThrow('Failed to load account: boom');
  });
});

describe('updateOwnAccount', () => {
  beforeEach(() => vi.clearAllMocks());

  it('updates only the whitelisted fields on the caller\'s own row and audits old/new', async () => {
    const read = builder({ data: before, error: null });
    const write = builder({ data: input, error: null });
    from.mockReturnValueOnce(read).mockReturnValueOnce(write);

    expect(await updateOwnAccount('u1', input)).toEqual(input);
    expect(write.update).toHaveBeenCalledWith(input);
    expect(write.eq).toHaveBeenCalledWith('id', 'u1');
    expect(createAuditLogEntry).toHaveBeenCalledWith({
      user_id: 'u1', action: 'UPDATE', resource_type: 'profile', resource_id: 'u1', old_data: before, new_data: input,
    });
  });

  it('throws and does not audit when the update fails', async () => {
    from.mockReturnValueOnce(builder({ data: before, error: null })).mockReturnValueOnce(builder({ data: null, error: { message: 'check violation' } }));
    await expect(updateOwnAccount('u1', input)).rejects.toThrow('Failed to update account: check violation');
    expect(createAuditLogEntry).not.toHaveBeenCalled();
  });
});
