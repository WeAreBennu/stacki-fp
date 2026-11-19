import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@/lib/submissions/submissionService', () => ({ getSubmission: vi.fn() }));
vi.mock('@/lib/audit/auditService', () => ({ createAuditLogEntry: vi.fn().mockResolvedValue(undefined) }));
vi.mock('@/lib/logging/logger', () => ({ logger: { error: vi.fn() } }));
vi.mock('@sentry/astro', () => ({ captureException: vi.fn() }));
vi.mock('@/lib/submissions/internalDataService', () => ({
  getInternalData: vi.fn(async () => ({ data: { start: { qp: { a: 1 } } }, version: 1 })),
}));
vi.mock('@/lib/db/supabase', () => ({ createServerClient: vi.fn(() => ({})) }));
vi.mock('@/lib/pdf', () => ({
  CLIENT_AUDIENCE: { kind: 'client' },
  buildPdfInput: vi.fn((submission, sections, copy, reviewedByEmail) => ({
    submission,
    sections,
    copy,
    reviewedByEmail,
  })),
  loadSubmissionSections: vi.fn().mockResolvedValue([]),
  lookupReviewerEmail: vi.fn().mockResolvedValue(null),
  loadBrandAssets: vi.fn().mockResolvedValue({ logo: 'logo', fontRegular: 'r', fontSemiBold: 'b', fontMono: 'm' }),
  pdfFilename: vi.fn(() => 'build-sheet-customer.pdf'),
  renderSubmissionPdf: vi.fn().mockResolvedValue(new Uint8Array([1, 2, 3])),
}));

import { GET } from '@/pages/api/submissions/[id]/pdf';
import { getSubmission } from '@/lib/submissions/submissionService';
import { createAuditLogEntry } from '@/lib/audit/auditService';
import { logger } from '@/lib/logging/logger';
import * as Sentry from '@sentry/astro';
import { loadBrandAssets, loadSubmissionSections, lookupReviewerEmail, renderSubmissionPdf } from '@/lib/pdf';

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
    vi.mocked(loadSubmissionSections).mockResolvedValue([]);
    vi.mocked(renderSubmissionPdf).mockResolvedValue(new Uint8Array([1, 2, 3]));
    vi.mocked(createAuditLogEntry).mockResolvedValue(undefined);
    vi.mocked(lookupReviewerEmail).mockResolvedValue(null);
    vi.mocked(loadBrandAssets).mockResolvedValue({
      logo: new Uint8Array(),
      fontRegular: new Uint8Array(),
      fontSemiBold: new Uint8Array(),
      fontMono: new Uint8Array(),
    });
  });

  it('loads the bundled brand assets and passes them to the renderer', async () => {
    await GET(ctx({ id: 'owner-1', role: 'client' }));
    expect(loadBrandAssets).toHaveBeenCalledWith();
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
  });

  it('returns the PDF for the owning client as the customer copy', async () => {
    const response = await GET(ctx({ id: 'owner-1', role: 'client' }));

    expect(response.status).toBe(200);
    expect(response.headers.get('Content-Type')).toBe('application/pdf');
    expect(response.headers.get('Content-Disposition')).toContain('attachment');
    expect(await response.arrayBuffer()).toEqual(new Uint8Array([1, 2, 3]).buffer);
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
    const asStaff = vi.mocked(renderSubmissionPdf);

    await GET(ctx({ id: 'admin-1', role: 'admin' }, '?copy=internal'));
    expect(asStaff).toHaveBeenLastCalledWith(expect.objectContaining({ copy: 'internal' }), expect.anything());
    // #121: the internal copy carries the internal (QP only) values.
    expect(vi.mocked(loadSubmissionSections).mock.lastCall?.[1]).toEqual({ kind: 'staff', internal: { start: { qp: { a: 1 } } } });

    await GET(ctx({ id: 'owner-1', role: 'client' }, '?copy=internal'));
    expect(asStaff).toHaveBeenLastCalledWith(expect.objectContaining({ copy: 'customer' }), expect.anything());
  });

  it('resolves the reviewer email for the internal copy only', async () => {
    vi.mocked(lookupReviewerEmail).mockResolvedValue('reviewer@qp.example');

    await GET(ctx({ id: 'admin-1', role: 'admin' }, '?copy=internal'));
    expect(lookupReviewerEmail).toHaveBeenCalledWith('reviewer-1');
    expect(renderSubmissionPdf).toHaveBeenLastCalledWith(
      expect.objectContaining({ reviewedByEmail: 'reviewer@qp.example' }),
      expect.anything(),
    );

    vi.mocked(lookupReviewerEmail).mockClear();
    await GET(ctx({ id: 'owner-1', role: 'client' }));
    expect(lookupReviewerEmail).not.toHaveBeenCalled();
  });

  it('returns 400 for a malformed submission id', async () => {
    const response = await GET({ ...ctx({ id: 'owner-1', role: 'client' }), params: { id: 'not-a-uuid' } });
    expect(response.status).toBe(400);
  });

  it('returns a clear 500 and keeps raw data reachable when PDF generation fails', async () => {
    vi.mocked(renderSubmissionPdf).mockRejectedValue(new Error('pdf-lib exploded'));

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

  it('returns a clear 500 when the flow sections cannot be resolved', async () => {
    vi.mocked(loadSubmissionSections).mockRejectedValue(new Error('missing module revision'));

    const response = await GET(ctx({ id: 'owner-1', role: 'client' }));
    expect(response.status).toBe(500);
  });

  it('still returns the PDF when the audit log write fails', async () => {
    vi.mocked(createAuditLogEntry).mockRejectedValue(new Error('db unavailable'));

    const response = await GET(ctx({ id: 'owner-1', role: 'client' }));
    expect(response.status).toBe(200);
  });
});
