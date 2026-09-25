import { describe, it, expect, vi } from 'vitest';

vi.mock('@/lib/submissions/submissionService', () => ({
  getSubmission: vi.fn(),
  listSubmissionVersions: vi.fn(),
}));

import { GET } from '@/pages/api/submissions/[id]/versions';
import { getSubmission, listSubmissionVersions } from '@/lib/submissions/submissionService';
import { encryptValue } from '@/lib/confidential/cipher';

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
    vi.mocked(getSubmission).mockResolvedValue({ id: SUBMISSION_ID, user_id: 'c', itar_controlled: false, form_schema_id: null } as any);
    vi.mocked(listSubmissionVersions).mockResolvedValue(versions as any);

    const response = await GET(ctx({ id: '1', email: 'a@b.com', role: 'admin' }));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(versions);
    expect(listSubmissionVersions).toHaveBeenCalledWith(SUBMISSION_ID);
  });
});

describe('versions of an ITAR controlled submission', () => {
  const controlled = { id: SUBMISSION_ID, user_id: 'c', itar_controlled: true, form_schema_id: 'f1' } as any;

  it('are hidden from staff who are not verified US persons', async () => {
    vi.mocked(getSubmission).mockResolvedValue(controlled);
    expect((await GET(ctx({ id: '1', role: 'admin', usPerson: false }))).status).toBe(404);
    vi.mocked(getSubmission).mockResolvedValue(null);
    expect((await GET(ctx({ id: '1', role: 'admin', usPerson: true }))).status).toBe(404);
  });

  it('are decrypted for a verified US person', async () => {
    process.env.CONFIDENTIAL_DATA_KEY = Buffer.alloc(32, 2).toString('base64');
    vi.mocked(getSubmission).mockResolvedValue(controlled);
    vi.mocked(listSubmissionVersions).mockResolvedValue([
      { id: 'v1', old_data: { die: { t: await encryptValue(1, 'f1:die.t') } }, new_data: { die: { t: await encryptValue(2, 'f1:die.t') } } },
    ] as any);

    const [version] = await (await GET(ctx({ id: '1', role: 'admin', usPerson: true }))).json();

    expect(version.old_data).toEqual({ die: { t: 1 } });
    expect(version.new_data).toEqual({ die: { t: 2 } });
    delete process.env.CONFIDENTIAL_DATA_KEY;
  });
});
