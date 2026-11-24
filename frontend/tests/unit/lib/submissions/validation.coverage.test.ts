import { describe, it, expect } from 'vitest';
import {
  updateSubmissionSchema,
  bulkUpdateSchema,
  submissionFiltersSchema,
  submissionIdSchema,
} from '@/lib/submissions/validation';

const ID = '3f2504e0-4f89-41d3-9a0c-0305e82c3301';

describe('submission validation (coverage)', () => {
  describe('updateSubmissionSchema', () => {
    const base = { edit_reason: 'fix typo', expected_version: 0 };

    it('accepts a status-only update', () => {
      expect(updateSubmissionSchema.safeParse({ ...base, status: 'approved' }).success).toBe(true);
    });

    it('accepts a review_notes-only update', () => {
      expect(updateSubmissionSchema.safeParse({ ...base, review_notes: '' }).success).toBe(true);
    });

    it('accepts a form_data-only update', () => {
      expect(updateSubmissionSchema.safeParse({ ...base, form_data: {} }).success).toBe(true);
    });

    it('rejects an update that changes nothing', () => {
      const result = updateSubmissionSchema.safeParse(base);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toBe(
          'At least one field must be provided for update'
        );
      }
    });

    it('rejects notes longer than 2000 characters', () => {
      const result = updateSubmissionSchema.safeParse({
        ...base,
        review_notes: 'x'.repeat(2001),
      });
      expect(result.success).toBe(false);
    });

    it('rejects an empty edit reason and a negative version', () => {
      expect(
        updateSubmissionSchema.safeParse({ ...base, edit_reason: '', status: 'draft' }).success
      ).toBe(false);
      expect(
        updateSubmissionSchema.safeParse({ ...base, expected_version: -1, status: 'draft' }).success
      ).toBe(false);
    });
  });

  describe('bulkUpdateSchema', () => {
    it('accepts a valid bulk update', () => {
      expect(
        bulkUpdateSchema.safeParse({ ids: [ID], status: 'rejected', review_notes: 'n' }).success
      ).toBe(true);
    });

    it('rejects an empty id list', () => {
      const result = bulkUpdateSchema.safeParse({ ids: [], status: 'draft' });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toBe('At least one submission ID required');
      }
    });

    it('rejects more than 100 ids', () => {
      const ids = Array.from({ length: 101 }, () => ID);
      const result = bulkUpdateSchema.safeParse({ ids, status: 'draft' });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toBe('Maximum 100 submissions per bulk update');
      }
    });

    it('rejects non-uuid ids', () => {
      const result = bulkUpdateSchema.safeParse({ ids: ['nope'], status: 'draft' });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toBe('Invalid submission ID format');
      }
    });

    it('rejects notes over 2000 characters', () => {
      expect(
        bulkUpdateSchema.safeParse({ ids: [ID], status: 'draft', review_notes: 'x'.repeat(2001) })
          .success
      ).toBe(false);
    });
  });

  describe('submissionFiltersSchema', () => {
    it('applies page and limit defaults', () => {
      expect(submissionFiltersSchema.parse({})).toEqual({ page: 1, limit: 50 });
    });

    it('accepts all filters together', () => {
      const parsed = submissionFiltersSchema.parse({
        search: 'abc',
        status: ['draft', 'approved'],
        user_id: ID,
        date_from: '2026-01-01T00:00:00Z',
        date_to: '2026-02-01T00:00:00Z',
        page: 2,
        limit: 100,
      });
      expect(parsed.status).toEqual(['draft', 'approved']);
      expect(parsed.limit).toBe(100);
    });

    it('rejects limits above 100 and non-positive pages', () => {
      expect(submissionFiltersSchema.safeParse({ limit: 101 }).success).toBe(false);
      expect(submissionFiltersSchema.safeParse({ page: 0 }).success).toBe(false);
    });

    it('takes a company as a slug only (#199)', () => {
      expect(submissionFiltersSchema.parse({ company: 'acme-inc' }).company).toBe('acme-inc');
      expect(submissionFiltersSchema.safeParse({ company: 'Acme Inc' }).success).toBe(false);
      expect(submissionFiltersSchema.safeParse({ company: ID }).success).toBe(true);
    });

    it('rejects an invalid user id and an invalid date', () => {
      expect(submissionFiltersSchema.safeParse({ user_id: 'x' }).success).toBe(false);
      expect(submissionFiltersSchema.safeParse({ date_from: 'yesterday' }).success).toBe(false);
    });
  });

  describe('submissionIdSchema', () => {
    it('accepts a uuid and rejects anything else', () => {
      expect(submissionIdSchema.safeParse({ id: ID }).success).toBe(true);
      expect(submissionIdSchema.safeParse({ id: '123' }).success).toBe(false);
    });
  });
});
