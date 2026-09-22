import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { safeApiErrorResponse } from '@/lib/errors/safeApiErrorResponse';
import { logger } from '@/lib/logging/logger';
import * as Sentry from '@sentry/astro';

vi.mock('@sentry/astro', () => ({
  captureException: vi.fn(),
}));

describe('safeApiErrorResponse', () => {
  let loggerErrorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    loggerErrorSpy = vi.spyOn(logger, 'error').mockImplementation(() => {});
    vi.mocked(Sentry.captureException).mockClear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('reports the error to Sentry', () => {
    const error = new Error('boom');

    safeApiErrorResponse(error);

    expect(Sentry.captureException).toHaveBeenCalledWith(error);
  });

  it('returns a generic error message in the response body, not the raw exception message', async () => {
    const error = new Error('relation "profiles" does not exist: internal db detail');

    const response = safeApiErrorResponse(error);
    const body = await response.json();

    expect(body.error).not.toContain('relation "profiles"');
    expect(body.error).not.toContain('internal db detail');
    expect(typeof body.error).toBe('string');
  });

  it('defaults to a 500 status', () => {
    const response = safeApiErrorResponse(new Error('boom'));

    expect(response.status).toBe(500);
  });

  it('uses the given status when provided', () => {
    const response = safeApiErrorResponse(new Error('boom'), 400);

    expect(response.status).toBe(400);
  });

  it('sets a JSON content type', () => {
    const response = safeApiErrorResponse(new Error('boom'));

    expect(response.headers.get('Content-Type')).toBe('application/json');
  });

  it('logs the real error message and stack for operators', () => {
    const error = new Error('relation "profiles" does not exist');

    safeApiErrorResponse(error);

    expect(loggerErrorSpy).toHaveBeenCalledOnce();
    const [, context] = loggerErrorSpy.mock.calls[0];
    expect(context).toMatchObject({ error: 'relation "profiles" does not exist' });
  });

  it('handles a non-Error thrown value without crashing', async () => {
    const response = safeApiErrorResponse('a plain string throw');
    const body = await response.json();

    expect(response.status).toBe(500);
    expect(typeof body.error).toBe('string');
  });

  it('reports a non-Error thrown value to Sentry too', () => {
    safeApiErrorResponse('a plain string throw');

    expect(Sentry.captureException).toHaveBeenCalledWith('a plain string throw');
  });
});
