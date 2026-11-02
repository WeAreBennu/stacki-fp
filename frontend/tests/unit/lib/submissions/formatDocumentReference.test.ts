import { describe, it, expect } from 'vitest';
import { formatDocumentReference } from '@/lib/submissions/formatDocumentReference';

describe('formatDocumentReference', () => {
  it('combines document number and revision', () => {
    expect(formatDocumentReference({ document_number: 'FM-1234', document_revision: 'B' })).toBe(
      'FM-1234 Rev B'
    );
  });

  it('shows the document number alone when revision is absent', () => {
    expect(formatDocumentReference({ document_number: 'FM-1234', document_revision: null })).toBe(
      'FM-1234'
    );
  });

  it('shows a dash when document number is absent', () => {
    expect(formatDocumentReference({ document_number: null, document_revision: null })).toBe('-');
  });
});
