import { describe, expect, it } from 'vitest';
import { recordFromRow, rowFromRecord } from '@/lib/pdf/stored/storedPdfRow';
import { storedPdfPath, SUBMISSION_PDF_BUCKET } from '@/lib/pdf/stored/storedPdfPath';
import { storedRecord } from './fixtures';

const row = {
  build_sheet_id: 'sheet-1',
  copy: 'customer',
  storage_path: 'sheet-1/customer.pdf',
  sheet_version: 3,
  sheet_updated_at: '2026-12-07T10:00:00.000Z',
  internal_version: null,
  generated_at: '2026-12-07T10:00:01.000Z',
};

describe('stored PDF rows', () => {
  it('maps a row to a record and back', () => {
    expect(recordFromRow(row)).toEqual(storedRecord());
    expect(rowFromRecord(storedRecord())).toEqual(row);
  });

  it('refuses a malformed row', () => {
    expect(() => recordFromRow({ ...row, copy: 'other' })).toThrow();
    expect(() => recordFromRow({ ...row, storage_path: '' })).toThrow();
  });

  it('keys the file by submission and copy in the private bucket', () => {
    expect(SUBMISSION_PDF_BUCKET).toBe('submission-pdfs');
    expect(storedPdfPath('sheet-1', 'internal')).toBe('sheet-1/internal.pdf');
  });
});
