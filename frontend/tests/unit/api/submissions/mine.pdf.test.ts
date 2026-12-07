import { describe, it, expect, vi } from 'vitest';

vi.mock('@/lib/submissions/submissionService', () => ({ getMySubmissionByReference: vi.fn() }));
vi.mock('@/lib/audit/auditService', () => ({ createAuditLogEntry: vi.fn().mockResolvedValue(undefined) }));
vi.mock('@/lib/logging/logger', () => ({ logger: { error: vi.fn() } }));
vi.mock('@sentry/astro', () => ({ captureException: vi.fn() }));
vi.mock('@/lib/db/supabase', () => ({ createServerClient: vi.fn(() => ({ server: true })) }));
vi.mock('@/lib/pdf', () => ({ pdfFilename: vi.fn(() => 'build-sheet-customer.pdf') }));
vi.mock('@/lib/pdf/stored', () => ({
  createSubmissionPdfDeps: vi.fn(() => ({ deps: true })),
  submissionPdfBytes: vi.fn(async () => new Uint8Array([1, 2, 3])),
}));

import { GET } from '@/pages/api/submissions/mine/[reference]/pdf';
import { getMySubmissionByReference } from '@/lib/submissions/submissionService';
import { submissionPdfBytes } from '@/lib/pdf/stored';

function ctx(user: any, reference: string) {
  return { locals: { user }, params: { reference } } as any;
}

const SUBMISSION = {
  id: 'sub-1',
  user_id: 'user-1',
  reference: 'BS-ABC12345',
  status: 'submitted',
  form_data: {},
  document_number: null,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
};

describe('GET /api/submissions/mine/[reference]/pdf', () => {
  it('returns 401 when unauthenticated', async () => {
    expect((await GET(ctx(null, 'BS-ABC12345'))).status).toBe(401);
  });

  it('returns 404 when the reference is not the signed-in user\'s own', async () => {
    vi.mocked(getMySubmissionByReference).mockResolvedValue(null);
    const response = await GET(ctx({ id: 'user-1', email: 'a@b.com', role: 'client' }, 'BS-OTHER0001'));
    expect(response.status).toBe(404);
  });

  it('downloads the customer copy for the owner', async () => {
    vi.mocked(getMySubmissionByReference).mockResolvedValue(SUBMISSION as any);
    const response = await GET(ctx({ id: 'user-1', email: 'a@b.com', role: 'client' }, 'BS-ABC12345'));
    expect(response.status).toBe(200);
    expect(response.headers.get('Content-Type')).toBe('application/pdf');
    expect(submissionPdfBytes).toHaveBeenCalledWith({ deps: true }, SUBMISSION, 'customer');
  });
});
