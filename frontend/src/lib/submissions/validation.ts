// Zod validation schemas for submission management
// Part of Issue #15 - Implement Admin Submission Management

import { z } from 'zod';

// Submission status enum - matches the real build_sheets_status_check
// constraint (supabase/migrations/20260915151261_update_build_sheets_table.sql).
export const submissionStatusSchema = z.enum([
  'draft',
  'submitted',
  'under_review',
  'approved',
  'rejected',
]);

// UUID validation
const uuidSchema = z.string().uuid('Invalid submission ID format');

// Update submission input schema. expected_version is always required (#10:
// optimistic concurrency - the caller must supply the version it read so a
// stale edit is rejected instead of silently overwriting someone else's).
// edit_reason is required for every edit (#45) except picking a submission up
// for review: a status-only move to under_review (QA Map: reason-not-required).
export const updateSubmissionSchema = z.object({
  status: submissionStatusSchema.optional(),
  review_notes: z.string().max(2000, 'Notes must be less than 2000 characters').optional(),
  form_data: z.record(z.string(), z.any()).optional(),
  edit_reason: z.string().min(1, 'Edit reason is required').optional(),
  expected_version: z.number().int().nonnegative(),
}).refine(
  (data) => data.status !== undefined || data.review_notes !== undefined || data.form_data !== undefined,
  { message: 'At least one field must be provided for update' }
).refine(
  (data) => data.edit_reason !== undefined || isStartingReview(data),
  { message: 'Edit reason is required', path: ['edit_reason'] }
);

function isStartingReview(data: { status?: string; review_notes?: string; form_data?: unknown }) {
  return data.status === 'under_review' && data.review_notes === undefined && data.form_data === undefined;
}

// Bulk update schema
export const bulkUpdateSchema = z.object({
  ids: z.array(uuidSchema).min(1, 'At least one submission ID required').max(100, 'Maximum 100 submissions per bulk update'),
  status: submissionStatusSchema,
  review_notes: z.string().max(2000, 'Notes must be less than 2000 characters').optional(),
});

// Submission filters schema
export const submissionFiltersSchema = z.object({
  search: z.string().optional(),
  status: z.array(submissionStatusSchema).optional(),
  user_id: uuidSchema.optional(),
  // A company slug (#199), as in /admin/companies/<slug>.
  company: z.string().max(90).regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Invalid company').optional(),
  date_from: z.string().datetime().optional(),
  date_to: z.string().datetime().optional(),
  page: z.number().int().positive().default(1),
  limit: z.number().int().positive().max(100).default(50),
});

// Submission ID parameter schema
export const submissionIdSchema = z.object({
  id: uuidSchema,
});

// Customer-facing filters (issue #13): same shape as submissionFiltersSchema
// but without user_id and company - a customer's requests are always scoped to their own
// id server-side (locals.user.id), never a client-supplied value.
export const customerSubmissionFiltersSchema = submissionFiltersSchema.omit({ user_id: true, company: true });

// Submission reference parameter schema: the human-readable identifier used
// in customer-facing URLs instead of the row id (AGENTS.md - no ids in URLs).
export const submissionReferenceSchema = z.object({
  reference: z.string().min(1, 'Reference is required'),
});

// Type exports
export type UpdateSubmissionInput = z.infer<typeof updateSubmissionSchema>;
export type BulkUpdateInput = z.infer<typeof bulkUpdateSchema>;
export type SubmissionFilters = z.infer<typeof submissionFiltersSchema>;
export type CustomerSubmissionFilters = z.infer<typeof customerSubmissionFiltersSchema>;
