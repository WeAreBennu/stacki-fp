// Submission rows whose profile is missing still list and load, with empty
// user fields (#10 failure handling).

import { describe, it, expect, vi, beforeEach } from 'vitest';

const mockFrom = vi.hoisted(() => vi.fn());

vi.mock('@/lib/db/supabase', () => ({
  createServerClient: () => ({ from: mockFrom }),
}));

import { listSubmissions, getSubmission } from '@/lib/submissions/submissionService';

const row = { id: 'sub-1', user_id: 'user-1', search_text: 'x', status: 'submitted', version: 1 };

function chain(result: unknown) {
  const c: any = {};
  for (const m of ['select', 'eq', 'order', 'range', 'single', 'in', 'gte', 'lte', 'ilike']) {
    c[m] = vi.fn().mockReturnValue(c);
  }
  c.range.mockResolvedValue(result);
  c.single.mockResolvedValue(result);
  return c;
}

describe('submissionService without a profile row', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('lists a submission with empty user fields when its profile is missing', async () => {
    mockFrom.mockImplementation((table: string) =>
      table === 'profiles'
        ? chain({ data: null, error: null })
        : chain({ data: [row], error: null, count: 1 })
    );

    const result = await listSubmissions({});

    expect(result.submissions[0]).toMatchObject({ id: 'sub-1', user_email: '', user_role: '' });
    expect(result.submissions[0]).not.toHaveProperty('search_text');
  });

  it('lists nothing when the query returns no data and no error', async () => {
    mockFrom.mockImplementation(() => chain({ data: null, error: null, count: null }));

    const result = await listSubmissions({});

    expect(result).toMatchObject({ submissions: [], total: 0, totalPages: 0 });
  });

  it('loads a submission with empty user fields when its profile is missing', async () => {
    mockFrom.mockImplementation((table: string) =>
      table === 'profiles' ? chain({ data: null, error: null }) : chain({ data: row, error: null })
    );

    const result = await getSubmission('sub-1');

    expect(result).toMatchObject({ id: 'sub-1', user_email: '', user_role: '' });
    expect(result).not.toHaveProperty('search_text');
  });
});
