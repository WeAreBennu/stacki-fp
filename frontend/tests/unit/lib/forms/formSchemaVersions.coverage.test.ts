// Coverage for the no-data path of the form schema version list

import { describe, it, expect, vi } from 'vitest';
import { listFormSchemaVersions } from '@/lib/forms/formSchemaVersions';

const mockSupabase = vi.hoisted(() => ({ from: vi.fn() }));

vi.mock('@/lib/db/supabase', () => ({
  createServerClient: () => mockSupabase,
}));

describe('listFormSchemaVersions with no data', () => {
  it('returns an empty list when the query returns no rows object', async () => {
    mockSupabase.from.mockReturnValue({
      select: vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          order: vi.fn().mockResolvedValue({ data: null, error: null }),
        }),
      }),
    });

    await expect(listFormSchemaVersions('form-without-history')).resolves.toEqual([]);
  });
});
