// Unit tests for form schema version reads

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { listFormSchemaVersions, getFormSchemaVersion } from '@/lib/forms/formSchemaVersions';

const mockSupabase = vi.hoisted(() => ({ from: vi.fn() }));

vi.mock('@/lib/db/supabase', () => ({
  createServerClient: () => mockSupabase,
}));

const row = {
  id: 'v-1',
  form_schema_id: 'form-1',
  revision: 1,
  name: 'Form',
  description: null,
  version: 1,
  schema: { steps: [{ id: 'step_1', title: 'Step 1', fields: [] }] },
  document_number: 'FM-1234',
  document_revision: 'A',
  edited_by: 'dev-1',
  edit_reason: 'Created',
  created_at: '2026-01-01T00:00:00Z',
};

describe('listFormSchemaVersions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns the revisions for a form, newest first, with steps unwrapped', async () => {
    const orderMock = vi.fn().mockResolvedValue({ data: [row], error: null });
    mockSupabase.from.mockReturnValue({
      select: vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({ order: orderMock }),
      }),
    });

    const versions = await listFormSchemaVersions('form-1');

    expect(mockSupabase.from).toHaveBeenCalledWith('form_schema_versions');
    expect(orderMock).toHaveBeenCalledWith('revision', { ascending: false });
    expect(versions).toEqual([{ ...row, steps: row.schema.steps }]);
  });

  it('throws when the query fails', async () => {
    mockSupabase.from.mockReturnValue({
      select: vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          order: vi.fn().mockResolvedValue({ data: null, error: { message: 'db down' } }),
        }),
      }),
    });

    await expect(listFormSchemaVersions('form-1')).rejects.toThrow('db down');
  });
});

describe('getFormSchemaVersion', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns one revision by number', async () => {
    const singleMock = vi.fn().mockResolvedValue({ data: row, error: null });
    const eqRevision = vi.fn().mockReturnValue({ single: singleMock });
    const eqForm = vi.fn().mockReturnValue({ eq: eqRevision });
    mockSupabase.from.mockReturnValue({ select: vi.fn().mockReturnValue({ eq: eqForm }) });

    const version = await getFormSchemaVersion('form-1', 1);

    expect(eqForm).toHaveBeenCalledWith('form_schema_id', 'form-1');
    expect(eqRevision).toHaveBeenCalledWith('revision', 1);
    expect(version).toEqual({ ...row, steps: row.schema.steps });
  });

  it('returns null when the revision does not exist', async () => {
    mockSupabase.from.mockReturnValue({
      select: vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            single: vi.fn().mockResolvedValue({ data: null, error: { code: 'PGRST116', message: 'none' } }),
          }),
        }),
      }),
    });

    expect(await getFormSchemaVersion('form-1', 99)).toBeNull();
  });

  it('throws on other query errors', async () => {
    mockSupabase.from.mockReturnValue({
      select: vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            single: vi.fn().mockResolvedValue({ data: null, error: { code: 'XX', message: 'boom' } }),
          }),
        }),
      }),
    });

    await expect(getFormSchemaVersion('form-1', 1)).rejects.toThrow('boom');
  });
});
