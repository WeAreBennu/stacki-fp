import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@/lib/submissions/submissionService', () => ({ getSubmission: vi.fn() }));
vi.mock('@/lib/audit/auditService', () => ({ createAuditLogEntry: vi.fn().mockResolvedValue(undefined) }));
vi.mock('@/lib/logging/logger', () => ({ logger: { error: vi.fn() } }));
vi.mock('@sentry/astro', () => ({ captureException: vi.fn() }));
vi.mock('@/lib/db/supabase', () => ({ createServerClient: vi.fn(() => ({ server: true })) }));
vi.mock('@/lib/pdf', () => ({ pdfFilename: vi.fn(() => 'build-sheet-customer.pdf') }));
vi.mock('@/lib/pdf/stored', () => ({
  createSubmissionPdfDeps: vi.fn(() => ({ deps: true })),
  submissionPdfBytes: vi.fn(),
}));

import { GET } from '@/pages/api/submissions/[id]/pdf';
import { getSubmission } from '@/lib/submissions/submissionService';
import { createAuditLogEntry } from '@/lib/audit/auditService';
import { logger } from '@/lib/logging/logger';
import * as Sentry from '@sentry/astro';
import { createSubmissionPdfDeps, submissionPdfBytes } from '@/lib/pdf/stored';

const SUBMISSION_ID = '11111111-1111-4111-8111-111111111111';

function ctx(user: any, query = '') {
  return {
    locals: { user },
    params: { id: SUBMISSION_ID },
    url: new URL(`https://portal.test/api/submissions/${SUBMISSION_ID}/pdf${query}`),
  } as any;
}

const submission = {
  id: SUBMISSION_ID,
  user_id: 'owner-1',
  status: 'submitted',
  document_number: 'QP-F-0412',
  created_at: '2026-10-27T09:14:00.000Z',
  reviewed_by: 'reviewer-1',
};

describe('GET /api/submissions/[id]/pdf', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getSubmission).mockResolvedValue(submission as any);
    vi.mocked(submissionPdfBytes).mockResolvedValue(new Uint8Array([1, 2, 3]));
    vi.mocked(createAuditLogEntry).mockResolvedValue(undefined);
  });

  it('returns 401 when unauthenticated', async () => {
    const response = await GET(ctx(null));
    expect(response.status).toBe(401);
  });

  it('returns 404 when the submission does not exist', async () => {
    vi.mocked(getSubmission).mockResolvedValue(null);
    const response = await GET(ctx({ id: 'owner-1', role: 'client' }));
    expect(response.status).toBe(404);
  });

  it('returns 404 for a client who does not own the submission', async () => {
    const response = await GET(ctx({ id: 'someone-else', role: 'client' }));
    expect(response.status).toBe(404);
    expect(submissionPdfBytes).not.toHaveBeenCalled();
  });

  it('returns the stored-or-rendered customer copy for the owning client', async () => {
    const response = await GET(ctx({ id: 'owner-1', role: 'client' }));

    expect(response.status).toBe(200);
    expect(response.headers.get('Content-Type')).toBe('application/pdf');
    expect(response.headers.get('Content-Disposition')).toContain('attachment');
    expect(await response.arrayBuffer()).toEqual(new Uint8Array([1, 2, 3]).buffer);
    expect(createSubmissionPdfDeps).toHaveBeenCalledWith({ server: true });
    expect(submissionPdfBytes).toHaveBeenCalledWith({ deps: true }, submission, 'customer');
    expect(createAuditLogEntry).toHaveBeenCalledWith({
      user_id: 'owner-1',
      action: 'VIEW',
      resource_type: 'submission',
      resource_id: SUBMISSION_ID,
    });
  });

  it('returns the PDF for staff regardless of ownership', async () => {
    const response = await GET(ctx({ id: 'admin-1', role: 'admin' }));
    expect(response.status).toBe(200);
  });

  it('only honours the internal copy query for staff', async () => {
    await GET(ctx({ id: 'admin-1', role: 'admin' }, '?copy=internal'));
    expect(vi.mocked(submissionPdfBytes).mock.lastCall?.[2]).toBe('internal');

    await GET(ctx({ id: 'owner-1', role: 'client' }, '?copy=internal'));
    expect(vi.mocked(submissionPdfBytes).mock.lastCall?.[2]).toBe('customer');
  });

  it('returns 400 for a malformed submission id', async () => {
    const response = await GET({ ...ctx({ id: 'owner-1', role: 'client' }), params: { id: 'not-a-uuid' } });
    expect(response.status).toBe(400);
  });

  it('returns a clear 500 and keeps raw data reachable when PDF generation fails', async () => {
    vi.mocked(submissionPdfBytes).mockRejectedValue(new Error('pdf-lib exploded'));

    const response = await GET(ctx({ id: 'owner-1', role: 'client' }));
    const body = await response.json();

    expect(response.status).toBe(500);
    expect(body.error).toMatch(/still available/);
    expect(createAuditLogEntry).not.toHaveBeenCalled();
    expect(logger.error).toHaveBeenCalledWith(
      'PDF generation failed',
      expect.objectContaining({ submissionId: SUBMISSION_ID, error: 'pdf-lib exploded' }),
    );
    expect(Sentry.captureException).toHaveBeenCalled();
  });

  it('still returns the PDF when the audit log write fails', async () => {
    vi.mocked(createAuditLogEntry).mockRejectedValue(new Error('db unavailable'));

    const response = await GET(ctx({ id: 'owner-1', role: 'client' }));
    expect(response.status).toBe(200);
  });
});
