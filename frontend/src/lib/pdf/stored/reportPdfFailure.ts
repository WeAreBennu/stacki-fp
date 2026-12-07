// Reports a PDF render or storage failure that must not fail the request:
// logged (ids and step only, never form data) and sent to Sentry.
import * as Sentry from '@sentry/astro';
import { logger } from '@/lib/logging/logger';

export function reportPdfFailure(error: unknown, context: Record<string, unknown>): void {
  const message = error instanceof Error ? error.message : String(error);
  logger.error('Submission PDF step failed', { ...context, error: message });
  Sentry.captureException(error);
}
