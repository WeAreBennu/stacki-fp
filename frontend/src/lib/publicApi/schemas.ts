// The stable contract of the public API (/api/v1): every response body is
// one of these Zod schemas, and the OpenAPI description is generated from
// them (./openapi). Change a shape here only in a backwards-compatible way
// (add optional fields); anything else needs a /api/v2.
//
// No row ids: a submission is known by its reference, a company by its
// slug, a person by their email.

import { z } from 'zod';
import { submissionStatusSchema } from '@/lib/submissions/validation';

export const apiCompanySchema = z.object({ slug: z.string(), name: z.string() });

export const apiSubmissionSummarySchema = z.object({
  reference: z.string(),
  status: submissionStatusSchema,
  document_number: z.string().nullable(),
  document_revision: z.string().nullable(),
  company: apiCompanySchema.nullable(),
  submitted_by: z.string().nullable().describe('Email of the client who made the submission'),
  version: z.number().int().describe('Increases by one on every change'),
  created_at: z.string(),
  updated_at: z.string(),
});

export const apiSubmissionSchema = apiSubmissionSummarySchema.extend({
  form_data: z.record(z.string(), z.unknown()).describe('The answers the client gave'),
  internal_data: z.record(z.string(), z.unknown()).describe('QP-only answers, by section, step and field'),
  review_notes: z.string().nullable(),
  reviewed_by: z.string().nullable().describe('Email of the QP reviewer'),
  rule_warnings: z.array(z.record(z.string(), z.unknown())).describe('Rule warnings still showing at submit'),
  flow_version: z.number().int().nullable(),
});

export const apiSubmissionListSchema = z.object({
  data: z.array(apiSubmissionSummarySchema),
  page: z.number().int(),
  limit: z.number().int(),
  total: z.number().int(),
  total_pages: z.number().int(),
});

export const API_ERROR_CODES = [
  'missing_api_key',
  'invalid_api_key',
  'invalid_request',
  'not_found',
  'internal_error',
] as const;

export const apiErrorSchema = z.object({
  error: z.object({ code: z.enum(API_ERROR_CODES), message: z.string() }),
});

export type ApiErrorCode = (typeof API_ERROR_CODES)[number];
export type ApiCompany = z.infer<typeof apiCompanySchema>;
export type ApiSubmissionSummary = z.infer<typeof apiSubmissionSummarySchema>;
export type ApiSubmission = z.infer<typeof apiSubmissionSchema>;
export type ApiSubmissionList = z.infer<typeof apiSubmissionListSchema>;
