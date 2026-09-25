import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const { getSubmission, readConfidentialFile, createAuditLogEntry } = vi.hoisted(() => ({
  getSubmission: vi.fn(),
  readConfidentialFile: vi.fn(),
  createAuditLogEntry: vi.fn(),
}));
vi.mock('@/lib/submissions/submissionService', () => ({ getSubmission }));
vi.mock('@/lib/audit/auditService', () => ({ createAuditLogEntry }));
vi.mock('@/lib/confidential/confidentialFiles', async (importActual) => ({
  ...(await importActual<typeof import('@/lib/confidential/confidentialFiles')>()),
  readConfidentialFile,
}));

import { GET } from '@/pages/api/submissions/[id]/files';
import { encryptValue } from '@/lib/confidential/cipher';

const ID = '123e4567-e89b-12d3-a456-426614174000';
const verified = { id: 'staff', email: 's@x.y', role: 'admin', usPerson: true };
const ref = (n: number) => ({ path: `c1/f1/drawing/${n}.enc`, name: `d"${n}".pdf`, size: 3, type: 'application/pdf', encrypted: true });

function ctx(user: unknown, query: string) {
  return { locals: { user }, params: { id: ID }, url: new URL(`http://localhost/api/submissions/x/files?${query}`) } as any;
}

describe('GET /api/submissions/[id]/files', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    process.env.CONFIDENTIAL_DATA_KEY = Buffer.alloc(32, 8).toString('base64');
    getSubmission.mockResolvedValue({
      id: ID, user_id: 'c1', form_schema_id: 'f1', itar_controlled: true,
      form_data: {
        s: {
          drawing: await encryptValue(ref(0), 'f1:s.drawing'),
          many: await encryptValue([{ ...ref(1), path: 'c1/f1/many/1.enc' }], 'f1:s.many'),
          forged: await encryptValue({ ...ref(2), path: 'other-user/f1/forged/2.enc' }, 'f1:s.forged'),
          plain: { path: 'c1/f1/plain/x.pdf', name: 'x.pdf', size: 1 },
        },
      },
    });
    readConfidentialFile.mockResolvedValue(new TextEncoder().encode('PDF'));
  });
  afterEach(() => {
    delete process.env.CONFIDENTIAL_DATA_KEY;
  });

  it('is for signed-in staff only', async () => {
    expect((await GET(ctx(null, 'field=s.drawing'))).status).toBe(401);
    expect((await GET(ctx({ ...verified, role: 'client' }, 'field=s.drawing'))).status).toBe(403);
  });

  it('streams the decrypted file as a download and logs it', async () => {
    const response = await GET(ctx(verified, 'field=s.drawing'));
    expect(response.status).toBe(200);
    expect(await response.text()).toBe('PDF');
    expect(response.headers.get('Content-Type')).toBe('application/pdf');
    expect(response.headers.get('Content-Disposition')).toBe('attachment; filename="d_0_.pdf"');
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(readConfidentialFile).toHaveBeenCalledWith(ref(0), 'f1', 'drawing');
    expect(createAuditLogEntry).toHaveBeenCalledWith(expect.objectContaining({ action: 'VIEW', itar_controlled: true }));
  });

  it('serves one file of a multi-file field by index', async () => {
    expect((await GET(ctx(verified, 'field=s.many&index=0'))).status).toBe(200);
    expect((await GET(ctx(verified, 'field=s.many&index=1'))).status).toBe(404);
  });

  it('refuses unverified staff, bad queries, plain uploads and files from someone else', async () => {
    for (const [user, query] of [
      [{ ...verified, usPerson: false }, 'field=s.drawing'],
      [verified, 'field=s'],
      [verified, 'field=s.drawing&index=-1'],
      [verified, 'field=s.drawing&index=1'],
      [verified, 'field=s.plain'],
      [verified, 'field=s.forged'],
      [verified, 'field=s.missing'],
    ] as const) {
      expect((await GET(ctx(user, query))).status).toBe(404);
    }
    getSubmission.mockResolvedValue(null);
    expect((await GET(ctx(verified, 'field=s.drawing'))).status).toBe(404);
    expect(readConfidentialFile).not.toHaveBeenCalled();
  });

  it('returns 500 without detail when the file cannot be read', async () => {
    readConfidentialFile.mockRejectedValue(new Error('storage: secret'));
    const response = await GET(ctx(verified, 'field=s.drawing'));
    expect(response.status).toBe(500);
    expect(await response.text()).not.toContain('secret');
  });
});
