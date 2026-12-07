// Responses of the public API (/api/v1). Every error has the same
// envelope, { error: { code, message } } (apiErrorSchema), and nothing is
// cached: the data changes and is QP-internal.

import type { ZodError } from 'zod';
import * as Sentry from '@sentry/astro';
import { logger } from '@/lib/logging/logger';
import type { ApiErrorCode } from './schemas';

const HEADERS = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' };

export function apiJson(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: HEADERS });
}

export function apiError(status: number, code: ApiErrorCode, message: string): Response {
  return apiJson({ error: { code, message } }, status);
}

export function invalidRequest(error: ZodError): Response {
  const message = error.issues.map(({ path, message }) => (path.length ? `${path.join('.')}: ${message}` : message)).join('; ');
  return apiError(400, 'invalid_request', message);
}

export const submissionNotFound = () => apiError(404, 'not_found', 'No submission has that reference.');

// Never echoes the raw error: it may hold database details. Logged instead.
export function internalError(error: unknown): Response {
  logger.error('Public API request failed', { error: error instanceof Error ? error.message : String(error) });
  Sentry.captureException(error);
  return apiError(500, 'internal_error', 'An unexpected error occurred. Please try again.');
}
