import { describe, it, expect } from 'vitest';
import { buildPdfInput } from '@/lib/pdf/buildPdfInput';

const submission = {
  id: 'sub-1',
  status: 'under_review',
  document_number: 'QP-F-0412',
  document_revision: 'C',
  review_notes: 'Looks good',
  created_at: '2026-10-27T09:14:00.000Z',
};

const sections = [{ title: 'Wire bond', group: 'Standard assembly 1', fields: [{ label: 'Wire diameter', value: '1 mil' }] }];

describe('buildPdfInput', () => {
  it('maps document fields and omits internal data for the customer copy', () => {
    const input = buildPdfInput(submission, sections, 'customer');

    expect(input.documentNumber).toBe('QP-F-0412');
    expect(input.documentRevision).toBe('C');
    expect(input.sections).toEqual(sections);
    expect(input.reviewNotes).toBeUndefined();
    expect(input.reviewedByEmail).toBeUndefined();
  });

  it('includes review notes and the reviewer email for the internal copy', () => {
    const input = buildPdfInput(submission, sections, 'internal', 'reviewer@qp.example');

    expect(input.reviewNotes).toBe('Looks good');
    expect(input.reviewedByEmail).toBe('reviewer@qp.example');
  });

  it('falls back to null document fields and reviewer when absent', () => {
    const { document_number, document_revision, review_notes, ...rest } = submission;
    const input = buildPdfInput(rest as any, sections, 'internal');

    expect(input.documentNumber).toBeNull();
    expect(input.documentRevision).toBeNull();
    expect(input.reviewNotes).toBeNull();
    expect(input.reviewedByEmail).toBeNull();
  });
});
