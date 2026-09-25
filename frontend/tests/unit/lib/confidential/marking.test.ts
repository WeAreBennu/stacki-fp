import { describe, it, expect, vi, beforeEach } from 'vitest';

const { from, createAuditLogEntry } = vi.hoisted(() => ({ from: vi.fn(), createAuditLogEntry: vi.fn() }));
vi.mock('@/lib/db/supabase', () => ({ createServerClient: () => ({ from }) }));
vi.mock('@/lib/audit/auditService', () => ({ createAuditLogEntry }));

import { getItarMarking, setItarMarking, DEFAULT_ITAR_MARKING } from '@/lib/confidential/marking';

function builder(result: unknown) {
  const b: Record<string, unknown> = {};
  for (const m of ['select', 'upsert', 'eq']) b[m] = vi.fn(() => b);
  b.maybeSingle = vi.fn(async () => result);
  b.single = vi.fn(async () => result);
  return b as Record<string, ReturnType<typeof vi.fn>>;
}

describe('getItarMarking', () => {
  beforeEach(() => vi.clearAllMocks());

  it('reads the admin-set marking text', async () => {
    const read = builder({ data: { value: 'Custom marking' }, error: null });
    from.mockReturnValue(read);
    expect(await getItarMarking()).toBe('Custom marking');
    expect(from).toHaveBeenCalledWith('app_settings');
    expect(read.eq).toHaveBeenCalledWith('key', 'itar_marking');
  });

  it('falls back to the standard wording when none is set', async () => {
    from.mockReturnValue(builder({ data: null, error: null }));
    expect(await getItarMarking()).toBe(DEFAULT_ITAR_MARKING);
  });

  it('still marks the output when the setting cannot be read', async () => {
    from.mockReturnValue(builder({ data: null, error: { message: 'db down' } }));
    expect(await getItarMarking()).toBe(DEFAULT_ITAR_MARKING);
  });

  it('uses standard wording that names ITAR and the State Department', () => {
    expect(DEFAULT_ITAR_MARKING).toContain('22 CFR 120-130');
    expect(DEFAULT_ITAR_MARKING).toContain('U.S. Department of State');
  });
});

describe('setItarMarking', () => {
  beforeEach(() => vi.clearAllMocks());

  it('saves the text, records who changed it and audits old and new', async () => {
    const read = builder({ data: { value: 'Old' }, error: null });
    const write = builder({ data: { value: 'New' }, error: null });
    from.mockReturnValueOnce(read).mockReturnValueOnce(write);

    expect(await setItarMarking('New', 'admin-1')).toBe('New');
    expect(write.upsert).toHaveBeenCalledWith(
      expect.objectContaining({ key: 'itar_marking', value: 'New', updated_by: 'admin-1' })
    );
    expect(createAuditLogEntry).toHaveBeenCalledWith({
      user_id: 'admin-1',
      action: 'UPDATE',
      resource_type: 'setting',
      resource_id: null,
      old_data: { key: 'itar_marking', value: 'Old' },
      new_data: { key: 'itar_marking', value: 'New' },
    });
  });

  it('throws and does not audit when saving fails', async () => {
    from.mockReturnValueOnce(builder({ data: null, error: null })).mockReturnValueOnce(builder({ data: null, error: { message: 'check violation' } }));
    await expect(setItarMarking('New', 'admin-1')).rejects.toThrow('Failed to save marking: check violation');
    expect(createAuditLogEntry).not.toHaveBeenCalled();
  });
});
