// The reusable parts of the OpenAPI description: the response schemas,
// generated from the Zod contract (../schemas) so the two cannot drift, and
// the shared error responses.

import { z } from 'zod';
import { apiErrorSchema, apiSubmissionListSchema, apiSubmissionSchema, apiSubmissionSummarySchema } from '../schemas';
import type { JsonSchema, ResponseObject } from './types';

function jsonSchemaOf(schema: z.ZodType): JsonSchema {
  const { $schema: _dialect, ...rest } = z.toJSONSchema(schema) as JsonSchema;
  return rest;
}

export const schemas: Record<string, JsonSchema> = {
  SubmissionSummary: jsonSchemaOf(apiSubmissionSummarySchema),
  Submission: jsonSchemaOf(apiSubmissionSchema),
  SubmissionList: jsonSchemaOf(apiSubmissionListSchema),
  Error: jsonSchemaOf(apiErrorSchema),
};

export const ref = (name: keyof typeof schemas & string): JsonSchema => ({ $ref: `#/components/schemas/${name}` });

export const jsonBody = (name: string, description: string): ResponseObject => ({
  description,
  content: { 'application/json': { schema: ref(name) } },
});

export const errorResponses: Record<string, ResponseObject> = {
  '401': jsonBody('Error', 'Missing, invalid or revoked API key (missing_api_key, invalid_api_key)'),
  '500': jsonBody('Error', 'Unexpected server error (internal_error)'),
};

export const notFoundResponse = jsonBody('Error', 'No submission has that reference (not_found)');
