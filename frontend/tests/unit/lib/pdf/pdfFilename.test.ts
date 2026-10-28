import { describe, it, expect } from 'vitest';
import { pdfFilename } from '@/lib/pdf/pdfFilename';

describe('pdfFilename', () => {
  it('builds a filename from the document number and copy', () => {
    expect(pdfFilename('QP-F-0412', 'customer')).toBe('QP-F-0412-customer.pdf');
  });

  it('sanitizes characters outside the safe set', () => {
    expect(pdfFilename('QP/F 0412!', 'internal')).toBe('QP-F-0412-internal.pdf');
  });

  it('falls back to a generic name when there is no document number', () => {
    expect(pdfFilename(null, 'customer')).toBe('build-sheet-customer.pdf');
  });
});
