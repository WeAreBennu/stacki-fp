// The Supabase I/O behind editUser: profile reads and writes, the sign-in
// email through the admin API, and the audit entry.

import { describe, it, expect, vi, beforeEach } from 'vitest';

const { createAuditLogEntry } = vi.hoisted(() => ({ createAuditLogEntry: vi.fn() }));
vi.mock('@/lib/audit/auditService', () => ({ createAuditLogEntry }));
const { companyAssignable } = vi.hoisted(() => ({ companyAssignable: vi.fn() }));
vi.mock('@/lib/companies/companyQueries', () => ({ companyAssignable }));

import { editUserDeps } from '@/lib/users/editUserDeps';

// Minimal PostgREST builder: chain methods return itself; the terminal ones resolve.
function builder(result: unknown) {
  const b: Record<string, ReturnType<typeof vi.fn>> = {};
  for (const m of ['select', 'update', 'eq', 'neq']) b[m] = vi.fn(() => b);
  for (const m of ['single', 'maybeSingle', 'limit']) b[m] = vi.fn(async () => result);
  return b;
}

const from = vi.fn();
const updateUserById = vi.fn();
const deps = editUserDeps({ from, auth: { admin: { updateUserById } } } as never);

beforeEach(() => vi.clearAllMocks());

describe('getProfile', () => {
  it('reads the whole profile, or null when there is none', async () => {
    const read = builder({ data: { id: 'u1' }, error: null });
    from.mockReturnValue(read);
    expect(await deps.getProfile('u1')).toEqual({ id: 'u1' });
    expect(read.eq).toHaveBeenCalledWith('id', 'u1');
    from.mockReturnValue(builder({ data: null, error: null }));
    expect(await deps.getProfile('u1')).toBeNull();
  });

  it('throws when the read fails', async () => {
    from.mockReturnValue(builder({ data: null, error: { message: 'down' } }));
    await expect(deps.getProfile('u1')).rejects.toThrow('Failed to get user: down');
  });
});

describe('emailTaken', () => {
  it('looks for another profile with that email', async () => {
    const read = builder({ data: [{ id: 'u2' }], error: null });
    from.mockReturnValue(read);
    expect(await deps.emailTaken('a@b.com', 'u1')).toBe(true);
    expect(read.eq).toHaveBeenCalledWith('email', 'a@b.com');
    expect(read.neq).toHaveBeenCalledWith('id', 'u1');
    from.mockReturnValue(builder({ data: [], error: null }));
    expect(await deps.emailTaken('a@b.com', 'u1')).toBe(false);
  });

  it('throws when the check fails', async () => {
    from.mockReturnValue(builder({ data: null, error: { message: 'down' } }));
    await expect(deps.emailTaken('a@b.com', 'u1')).rejects.toThrow('Failed to check email: down');
  });
});

describe('setAuthEmail', () => {
  it('sets the sign-in email, confirmed, through the admin API', async () => {
    updateUserById.mockResolvedValue({ error: null });
    expect(await deps.setAuthEmail('u1', 'a@b.com')).toBe('ok');
    expect(updateUserById).toHaveBeenCalledWith('u1', { email: 'a@b.com', email_confirm: true });
  });

  it('reports an email another sign-in already uses', async () => {
    updateUserById.mockResolvedValue({ error: { code: 'email_exists', message: 'exists' } });
    expect(await deps.setAuthEmail('u1', 'a@b.com')).toBe('taken');
  });

  it('throws on any other failure', async () => {
    updateUserById.mockResolvedValue({ error: { message: 'down' } });
    await expect(deps.setAuthEmail('u1', 'a@b.com')).rejects.toThrow('Failed to change sign-in email: down');
  });
});

describe('updateProfile', () => {
  it('writes the changes and returns the saved user', async () => {
    const write = builder({ data: { id: 'u1', first_name: 'Ada' }, error: null });
    from.mockReturnValue(write);
    expect(await deps.updateProfile('u1', { first_name: 'Ada' })).toEqual({ ok: true, user: { id: 'u1', first_name: 'Ada' } });
    expect(write.update).toHaveBeenCalledWith({ first_name: 'Ada' });
  });

  it('returns the database error code and message', async () => {
    from.mockReturnValue(builder({ data: null, error: { code: '23505', message: 'dup' } }));
    expect(await deps.updateProfile('u1', { email: 'a@b.com' })).toEqual({ ok: false, code: '23505', message: 'dup' });
    from.mockReturnValue(builder({ data: null, error: { message: 'gone' } }));
    expect(await deps.updateProfile('u1', { email: 'a@b.com' })).toEqual({ ok: false, code: '', message: 'gone' });
  });
});

describe('companyAssignable', () => {
  it('asks the companies table on the same client', async () => {
    companyAssignable.mockResolvedValue(true);
    expect(await deps.companyAssignable('c1')).toBe(true);
    expect(companyAssignable).toHaveBeenCalledWith(expect.objectContaining({ from }), 'c1');
  });
});

describe('audit', () => {
  it('writes a user UPDATE entry by the admin with old and new values', async () => {
    await deps.audit({ actorId: 'admin1', userId: 'u1', old: { email: 'a' }, new: { email: 'b' } });
    expect(createAuditLogEntry).toHaveBeenCalledWith({
      user_id: 'admin1',
      action: 'UPDATE',
      resource_type: 'user',
      resource_id: 'u1',
      old_data: { email: 'a' },
      new_data: { email: 'b' },
    });
  });
});

describe('main contact (#199)', () => {
  it('finds the company a user is main contact of, or null', async () => {
    const read = builder({ data: { id: 'c1' }, error: null });
    from.mockReturnValue(read);
    expect(await deps.mainContactCompany('u1')).toBe('c1');
    expect(from).toHaveBeenCalledWith('companies');
    expect(read.eq).toHaveBeenCalledWith('main_contact_id', 'u1');
    from.mockReturnValue(builder({ data: null, error: null }));
    expect(await deps.mainContactCompany('u1')).toBeNull();
  });

  it('throws when the main contact read fails', async () => {
    from.mockReturnValue(builder({ data: null, error: { message: 'down' } }));
    await expect(deps.mainContactCompany('u1')).rejects.toThrow('Failed to check the main contact: down');
  });

  it('audits the cleared main contact on the company', async () => {
    await deps.auditMainContactCleared({ actorId: 'a1', userId: 'u1', companyId: 'c1' });
    expect(createAuditLogEntry).toHaveBeenCalledWith({
      user_id: 'a1',
      action: 'UPDATE',
      resource_type: 'company',
      resource_id: 'c1',
      old_data: { main_contact_id: 'u1' },
      new_data: { main_contact_id: null },
    });
  });
});
