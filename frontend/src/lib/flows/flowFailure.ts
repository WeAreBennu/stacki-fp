// The error response for a build sheet write: a pinned module revision that
// is gone is a 409 the client can act on; anything else is a safe 500.
import * as Sentry from '@sentry/astro';
import { safeApiErrorResponse } from '@/lib/errors/safeApiErrorResponse';
import { MissingModuleError, MissingRevisionError } from '@/lib/flows/flowErrors';
import { jsonResponse } from '@/lib/flows/flowResponses';

export function flowFailure(error: unknown): Response {
  if (error instanceof MissingRevisionError || error instanceof MissingModuleError) {
    Sentry.captureException(error);
    return jsonResponse(
      { error: 'This build sheet version is no longer available. Contact QP.' },
      409,
    );
  }
  return safeApiErrorResponse(error);
}
