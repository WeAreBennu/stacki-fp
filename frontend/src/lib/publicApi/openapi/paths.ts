// The operations of the public API, one per route file under
// src/pages/api/v1 (a unit test keeps the two in step). Paths are relative
// to the server URL, /api/v1.

import { DEFAULT_LIMIT, MAX_LIMIT } from '../listQuery';
import { submissionStatusSchema } from '@/lib/submissions/validation';
import { errorResponses, jsonBody, notFoundResponse } from './components';
import type { Parameter, PathItem } from './types';

const reference: Parameter = {
  name: 'reference',
  in: 'path',
  required: true,
  description: 'The submission reference, e.g. BS-1A2B3C4D or a document number with revision',
  schema: { type: 'string' },
};

const listParameters: Parameter[] = [
  {
    name: 'status',
    in: 'query',
    description: 'Comma-separated statuses to include, e.g. submitted,under_review',
    schema: { type: 'string', examples: [submissionStatusSchema.options.join(',')] },
  },
  {
    name: 'updated_since',
    in: 'query',
    description: 'Only submissions changed at or after this time (ISO 8601 with offset)',
    schema: { type: 'string', format: 'date-time' },
  },
  { name: 'page', in: 'query', description: 'Page number, from 1', schema: { type: 'integer', minimum: 1, default: 1 } },
  {
    name: 'limit',
    in: 'query',
    description: 'Submissions per page',
    schema: { type: 'integer', minimum: 1, maximum: MAX_LIMIT, default: DEFAULT_LIMIT },
  },
];

const badRequest = { '400': jsonBody('Error', 'Invalid query or path parameter (invalid_request)') };

export const paths: Record<string, PathItem> = {
  '/submissions': {
    get: {
      operationId: 'listSubmissions',
      summary: 'List submissions',
      description: 'Ordered by updated_at, oldest first, then reference. Use updated_since to sync changes.',
      tags: ['Submissions'],
      parameters: listParameters,
      responses: { '200': jsonBody('SubmissionList', 'One page of submissions'), ...badRequest, ...errorResponses },
    },
  },
  '/submissions/{reference}': {
    get: {
      operationId: 'getSubmission',
      summary: 'Get one submission',
      description: 'The staff view: the client answers, the QP-only answers and the review fields.',
      tags: ['Submissions'],
      parameters: [reference],
      responses: { '200': jsonBody('Submission', 'The submission'), ...badRequest, '404': notFoundResponse, ...errorResponses },
    },
  },
  '/submissions/{reference}/pdf': {
    get: {
      operationId: 'getSubmissionPdf',
      summary: 'Download the internal PDF of a submission',
      tags: ['Submissions'],
      parameters: [reference],
      responses: {
        '200': { description: 'The internal (QP) copy of the PDF', content: { 'application/pdf': { schema: { type: 'string', contentMediaType: 'application/pdf' } } } },
        ...badRequest,
        '404': notFoundResponse,
        ...errorResponses,
      },
    },
  },
  '/openapi.json': {
    get: {
      operationId: 'getOpenApi',
      summary: 'This OpenAPI description',
      tags: ['Meta'],
      security: [],
      responses: { '200': { description: 'OpenAPI 3.1 document', content: { 'application/json': { schema: { type: 'object' } } } } },
    },
  },
};
