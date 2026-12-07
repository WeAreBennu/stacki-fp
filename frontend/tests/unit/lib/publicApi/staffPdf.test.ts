import { describe, expect, it, vi } from 'vitest';

const pdf = vi.hoisted(() => ({
  buildPdfInput: vi.fn(() => ({ input: true })),
  loadBrandAssets: vi.fn(async () => ({ assets: true })),
  loadSubmissionSections: vi.fn(async () => [{ title: 'Start', fields: [] }]),
  lookupReviewerEmail: vi.fn(async () => 'qa@qp.example'),
  pdfFilename: vi.fn(() => 'QP-F-001-internal.pdf'),
  renderSubmissionPdf: vi.fn(async () => new Uint8Array([1, 2])),
}));
const { getInternalData } = vi.hoisted(() => ({ getInternalData: vi.fn(async () => ({ data: { start: {} }, version: 1 })) }));
vi.mock('@/lib/pdf', () => pdf);
vi.mock('@/lib/submissions/internalDataService', () => ({ getInternalData }));

import { staffPdf } from '@/lib/publicApi/staffPdf';
import { ROW } from './fixtures';

describe('staffPdf', () => {
  it('renders the internal copy with the internal answers, as the staff route does', async () => {
    const db = {} as never;
    expect(await staffPdf(db, ROW)).toEqual({ bytes: new Uint8Array([1, 2]), filename: 'QP-F-001-internal.pdf' });
    expect(getInternalData).toHaveBeenCalledWith(db, 'row-uuid');
    expect(pdf.loadSubmissionSections).toHaveBeenCalledWith(ROW, { kind: 'staff', internal: { start: {} } });
    expect(pdf.lookupReviewerEmail).toHaveBeenCalledWith('reviewer-1');
    expect(pdf.buildPdfInput).toHaveBeenCalledWith(ROW, [{ title: 'Start', fields: [] }], 'internal', 'qa@qp.example');
    expect(pdf.renderSubmissionPdf).toHaveBeenCalledWith({ input: true }, { assets: true });
    expect(pdf.pdfFilename).toHaveBeenCalledWith('QP-F-001', 'internal');
  });

  it('names a legacy submission without a document number', async () => {
    await staffPdf({} as never, { ...ROW, document_number: undefined });
    expect(pdf.pdfFilename).toHaveBeenLastCalledWith(null, 'internal');
  });
});
