// Zod validation schemas for submission management
// Part of Issue #15 - Implement Admin Submission Management

import { z } from 'zod';

// Submission status enum
export const submissionStatusSchema = z.enum([
  'draft',
  'submitted',
  'under_review',
  'approved',
  'rejected',
]);

// UUID validation
const uuidSchema = z.string().uuid('Invalid submission ID format');

// Update submission input schema
export const updateSubmissionSchema = z.object({
  status: submissionStatusSchema.optional(),
  review_notes: z.string().max(2000, 'Review notes must be less than 2000 characters').optional(),
  form_data: z.record(z.any()).optional(),
}).refine(
  (data) => Object.keys(data).length > 0,
  { message: 'At least one field must be provided for update' }
);

// Bulk update schema
export const bulkUpdateSchema = z.object({
  ids: z.array(uuidSchema).min(1, 'At least one submission ID required').max(100, 'Maximum 100 submissions per bulk update'),
  status: submissionStatusSchema,
  review_notes: z.string().max(2000, 'Review notes must be less than 2000 characters').optional(),
});

// Submission filters schema
export const submissionFiltersSchema = z.object({
  search: z.string().optional(),
  status: z.array(submissionStatusSchema).optional(),
  user_id: uuidSchema.optional(),
  date_from: z.string().datetime().optional(),
  date_to: z.string().datetime().optional(),
  page: z.number().int().positive().default(1),
  limit: z.number().int().positive().max(100).default(50),
});

// Submission ID parameter schema
export const submissionIdSchema = z.object({
  id: uuidSchema,
});

// Type exports
export type UpdateSubmissionInput = z.infer<typeof updateSubmissionSchema>;
export type BulkUpdateInput = z.infer<typeof bulkUpdateSchema>;
export type SubmissionFilters = z.infer<typeof submissionFiltersSchema>;
