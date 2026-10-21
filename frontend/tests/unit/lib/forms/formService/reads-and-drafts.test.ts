// Unit tests for formService reads (getFormSchema, listFormSchemas) and drafts.

import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  getFormSchema,
  listFormSchemas,
  getDraft,
  saveDraft,
  deleteDraft,
} from '@/lib/forms/formService';

const mockSupabase = vi.hoisted(() => ({ from: vi.fn() }));

vi.mock('@/lib/db/supabase', () => ({
  createServerClient: () => mockSupabase,
}));

vi.mock('@/lib/audit/auditService', () => ({
  createAuditLogEntry: vi.fn(),
}));

const row = {
  id: 'form-1',
  name: 'Form',
  slug: 'form',
  description: null,
  version: 1,
  schema: { steps: [] },
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
  created_by: 'user-1',
};

describe('getFormSchema', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns the mapped schema for an active form', async () => {
    mockSupabase.from.mockReturnValue({
      select: vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          is: vi.fn().mockReturnValue({
            single: vi.fn().mockResolvedValue({ data: row, error: null }),
          }),
        }),
      }),
    });

    const schema = await getFormSchema('form-1');

    expect(schema).toMatchObject({ id: 'form-1', slug: 'form', steps: [] });
  });

  it('returns null when the form does not exist', async () => {
    mockSupabase.from.mockReturnValue({
      select: vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          is: vi.fn().mockReturnValue({
            single: vi.fn().mockResolvedValue({ data: null, error: { code: 'PGRST116', message: 'none' } }),
          }),
        }),
      }),
    });

    expect(await getFormSchema('missing')).toBeNull();
  });

  it('throws on other query errors', async () => {
    mockSupabase.from.mockReturnValue({
      select: vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          is: vi.fn().mockReturnValue({
            single: vi.fn().mockResolvedValue({ data: null, error: { code: 'XX', message: 'db down' } }),
          }),
        }),
      }),
    });

    await expect(getFormSchema('form-1')).rejects.toThrow('db down');
  });
});

describe('listFormSchemas', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns active forms newest first, mapped', async () => {
    mockSupabase.from.mockReturnValue({
      select: vi.fn().mockReturnValue({
        is: vi.fn().mockReturnValue({
          order: vi.fn().mockResolvedValue({ data: [row], error: null }),
        }),
      }),
    });

    const schemas = await listFormSchemas();

    expect(schemas).toHaveLength(1);
    expect(schemas[0]).toMatchObject({ id: 'form-1', steps: [] });
  });

  it('returns an empty list when there is no data', async () => {
    mockSupabase.from.mockReturnValue({
      select: vi.fn().mockReturnValue({
        is: vi.fn().mockReturnValue({
          order: vi.fn().mockResolvedValue({ data: null, error: null }),
        }),
      }),
    });

    expect(await listFormSchemas()).toEqual([]);
  });

  it('throws when the query fails', async () => {
    mockSupabase.from.mockReturnValue({
      select: vi.fn().mockReturnValue({
        is: vi.fn().mockReturnValue({
          order: vi.fn().mockResolvedValue({ data: null, error: { message: 'db down' } }),
        }),
      }),
    });

    await expect(listFormSchemas()).rejects.toThrow('db down');
  });
});

describe('drafts', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('getDraft returns the draft, null when absent, and throws on other errors', async () => {
    const draft = { form_id: 'f', user_id: 'u', current_step: 0 };
    const chain = (result: unknown) => ({
      select: vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({ single: vi.fn().mockResolvedValue(result) }),
        }),
      }),
    });

    mockSupabase.from.mockReturnValueOnce(chain({ data: draft, error: null }));
    expect(await getDraft('f', 'u')).toEqual(draft);

    mockSupabase.from.mockReturnValueOnce(chain({ data: null, error: { code: 'PGRST116', message: 'none' } }));
    expect(await getDraft('f', 'u')).toBeNull();

    mockSupabase.from.mockReturnValueOnce(chain({ data: null, error: { code: 'XX', message: 'boom' } }));
    await expect(getDraft('f', 'u')).rejects.toThrow('boom');
  });

  it('saveDraft upserts on (form_id, user_id) and returns the saved draft', async () => {
    const saved = { form_id: 'f', user_id: 'u', current_step: 1 };
    const upsert = vi.fn().mockReturnValue({
      select: vi.fn().mockReturnValue({
        single: vi.fn().mockResolvedValue({ data: saved, error: null }),
      }),
    });
    mockSupabase.from.mockReturnValue({ upsert });

    const result = await saveDraft({
      form_id: 'f',
      user_id: 'u',
      current_step: 1,
      completed_steps: [0],
      data: {},
    });

    expect(upsert).toHaveBeenCalledWith(expect.objectContaining({ form_id: 'f' }), {
      onConflict: 'form_id,user_id',
    });
    expect(result).toEqual(saved);
  });

  it('saveDraft throws when the upsert fails', async () => {
    mockSupabase.from.mockReturnValue({
      upsert: vi.fn().mockReturnValue({
        select: vi.fn().mockReturnValue({
          single: vi.fn().mockResolvedValue({ data: null, error: { message: 'write failed' } }),
        }),
      }),
    });

    await expect(
      saveDraft({ form_id: 'f', user_id: 'u', current_step: 0, completed_steps: [], data: {} })
    ).rejects.toThrow('write failed');
  });

  it('deleteDraft deletes the user draft and throws on failure', async () => {
    const eqUser = vi.fn().mockResolvedValue({ error: null });
    mockSupabase.from.mockReturnValueOnce({
      delete: vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({ eq: eqUser }),
      }),
    });
    await expect(deleteDraft('f', 'u')).resolves.toBeUndefined();

    mockSupabase.from.mockReturnValueOnce({
      delete: vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({ eq: vi.fn().mockResolvedValue({ error: { message: 'nope' } }) }),
      }),
    });
    await expect(deleteDraft('f', 'u')).rejects.toThrow('nope');
  });
});
