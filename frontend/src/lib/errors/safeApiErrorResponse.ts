import * as Sentry from '@sentry/astro';
import { logger } from '@/lib/logging/logger';

const GENERIC_MESSAGE = 'An unexpected error occurred. Please try again.';

// Never echoes the raw exception message back to the caller - it may
// contain internal details (db error text, file paths, stack frames).
// The real message is logged server-side for operators instead.
export function safeApiErrorResponse(error: unknown, status = 500): Response {
  const message = error instanceof Error ? error.message : String(error);
  const stack = error instanceof Error ? error.stack : undefined;
  logger.error('API request failed', { error: message, stack });
  Sentry.captureException(error);

  return new Response(JSON.stringify({ error: GENERIC_MESSAGE }), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}
