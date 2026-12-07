// The v1 route files: each goes through withApiKey, validates its input and
// answers the public envelope. The guard itself is tested in lib/apiKeys.
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  listApiSubmissions: vi.fn(),
  getApiSubmission: vi.fn(),
  findSubmissionRow: vi.fn(),
  staffPdf: vi.fn(),
}));
vi.mock('@/lib/publicApi/withApiKey', () => ({
  withApiKey: (handler: (context: unknown, db: unknown) => Promise<Response>) => (context: unknown) => handler(context, 'db'),
}));
vi.mock('@/lib/publicApi/listApiSubmissions', () => ({ listApiSubmissions: mocks.listApiSubmissions }));
vi.mock('@/lib/publicApi/getApiSubmission', () => ({ getApiSubmission: mocks.getApiSubmission }));
vi.mock('@/lib/publicApi/submissionRows', () => ({ findSubmissionRow: mocks.findSubmissionRow }));
vi.mock('@/lib/publicApi/staffPdf', () => ({ staffPdf: mocks.staffPdf }));

import { GET as list } from '@/pages/api/v1/submissions/index';
import { GET as detail } from '@/pages/api/v1/submissions/[reference]';
import { GET as pdf } from '@/pages/api/v1/submissions/[reference]/pdf';
import { GET as openapi } from '@/pages/api/v1/openapi.json';

const ctx = (query = '', params: Record<string, string | undefined> = {}) =>
  ({ url: new URL(`http://localhost/api/v1/submissions${query}`), params }) as never;

beforeEach(() => vi.clearAllMocks());

describe('GET /api/v1/submissions', () => {
  it('lists with the parsed query', async () => {
    mocks.listApiSubmissions.mockResolvedValue({ data: [], page: 1, limit: 5, total: 0, total_pages: 0 });
    const response = await list(ctx('?status=submitted&limit=5'));
    expect(response.status).toBe(200);
    expect(mocks.listApiSubmissions).toHaveBeenCalledWith('db', { status: ['submitted'], page: 1, limit: 5 });
  });

  it('answers 400 invalid_request for a bad query', async () => {
    const response = await list(ctx('?limit=500'));
    expect(response.status).toBe(400);
    expect((await response.json()).error.code).toBe('invalid_request');
  });
});

describe('GET /api/v1/submissions/{reference}', () => {
  it('answers the submission, 404 when there is none, 400 without a reference', async () => {
    mocks.getApiSubmission.mockResolvedValueOnce({ reference: 'BS-1' });
    const found = await detail(ctx('', { reference: 'BS-1' }));
    expect(await found.json()).toEqual({ reference: 'BS-1' });
    expect(mocks.getApiSubmission).toHaveBeenCalledWith('db', 'BS-1');

    mocks.getApiSubmission.mockResolvedValueOnce(null);
    const missing = await detail(ctx('', { reference: 'BS-2' }));
    expect([missing.status, (await missing.json()).error.code]).toEqual([404, 'not_found']);

    expect((await detail(ctx('', { reference: '' }))).status).toBe(400);
  });
});

describe('GET /api/v1/submissions/{reference}/pdf', () => {
  it('sends the staff PDF as an attachment', async () => {
    mocks.findSubmissionRow.mockResolvedValueOnce({ id: 'r1' });
    mocks.staffPdf.mockResolvedValueOnce({ bytes: new Uint8Array([37, 80]), filename: 'QP-internal.pdf' });
    const response = await pdf(ctx('', { reference: 'BS-1' }));
    expect(response.headers.get('Content-Type')).toBe('application/pdf');
    expect(response.headers.get('Content-Disposition')).toBe('attachment; filename="QP-internal.pdf"');
    expect(mocks.staffPdf).toHaveBeenCalledWith('db', { id: 'r1' });
  });

  it('answers 404 for an unknown reference and 400 without one', async () => {
    mocks.findSubmissionRow.mockResolvedValueOnce(null);
    expect((await pdf(ctx('', { reference: 'BS-9' }))).status).toBe(404);
    expect((await pdf(ctx('', {}))).status).toBe(400);
    expect(mocks.staffPdf).not.toHaveBeenCalled();
  });
});

describe('GET /api/v1/openapi.json', () => {
  it('serves the OpenAPI document without a key', async () => {
    const response = await (openapi as unknown as () => Response)();
    expect((await response.json()).openapi).toBe('3.1.0');
  });
});
