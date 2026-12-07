// Shared fakes for the stored submission PDF tests.
import { vi } from 'vitest';
import type {
  PdfSourceSubmission,
  StoredPdfRecord,
  SubmissionPdfDeps,
  SubmissionPdfStore,
} from '@/lib/pdf/stored';

export const SUBMISSION: PdfSourceSubmission = {
  id: 'sheet-1',
  status: 'submitted',
  version: 3,
  updated_at: '2026-12-07T10:00:00.000Z',
  created_at: '2026-12-07T09:00:00.000Z',
  form_data: {},
  reviewed_by: 'reviewer-1',
};

export function storedRecord(overrides: Partial<StoredPdfRecord> = {}): StoredPdfRecord {
  return {
    submissionId: 'sheet-1',
    copy: 'customer',
    path: 'sheet-1/customer.pdf',
    revision: { sheetVersion: 3, sheetUpdatedAt: '2026-12-07T10:00:00.000Z', internalVersion: null },
    generatedAt: '2026-12-07T10:00:01.000Z',
    ...overrides,
  };
}

export function fakeDeps() {
  const store = {
    find: vi.fn<SubmissionPdfStore['find']>().mockResolvedValue(null),
    download: vi.fn<SubmissionPdfStore['download']>().mockResolvedValue(new Uint8Array([9])),
    save: vi.fn<SubmissionPdfStore['save']>().mockResolvedValue(undefined),
  };
  return {
    store,
    revisionOf: vi.fn<SubmissionPdfDeps['revisionOf']>().mockResolvedValue(storedRecord().revision),
    render: vi.fn<SubmissionPdfDeps['render']>().mockResolvedValue(new Uint8Array([1, 2])),
    now: () => new Date('2026-12-07T12:00:00.000Z'),
    report: vi.fn<SubmissionPdfDeps['report']>(),
  };
}
