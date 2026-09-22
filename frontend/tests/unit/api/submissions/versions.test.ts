import { describe, it, expect, vi } from 'vitest';

vi.mock('@/lib/submissions/submissionService', () => ({
  listSubmissionVersions: vi.fn(),
}));

import { GET } from '@/pages/api/submissions/[id]/versions';
import { listSubmissionVersions } from '@/lib/submissions/submissionService';

const SUBMISSION_ID = '123e4567-e89b-12d3-a456-426614174000';

function ctx(user: any) {
  return {
    locals: { user },
    params: { id: SUBMISSION_ID },
  } as any;
}

describe('GET /api/submissions/[id]/versions', () => {
  it('returns 401 when unauthenticated', async () => {
    expect((await GET(ctx(null))).status).toBe(401);
  });

  it('returns 403 for a client role', async () => {
    expect((await GET(ctx({ id: '1', email: 'a@b.com', role: 'client' }))).status).toBe(403);
  });

  it('returns the version history for an admin', async () => {
    const versions = [
      {
        id: 'v1',
        submission_id: SUBMISSION_ID,
        edited_by: 'admin-1',
        edit_reason: 'Customer requested a spec change',
        old_data: { width: 10 },
        new_data: { width: 12 },
        created_at: 't',
      },
    ];
    vi.mocked(listSubmissionVersions).mockResolvedValue(versions as any);

    const response = await GET(ctx({ id: '1', email: 'a@b.com', role: 'admin' }));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(versions);
    expect(listSubmissionVersions).toHaveBeenCalledWith(SUBMISSION_ID);
  });
});
