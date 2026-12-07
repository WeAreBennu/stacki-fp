import { describe, it, expect, vi } from 'vitest';
import * as Sentry from '@sentry/astro';
import { flowFailure } from '@/lib/flows/flowFailure';
import { MissingModuleError, MissingRevisionError } from '@/lib/flows/flowErrors';

vi.mock('@sentry/astro', () => ({ captureException: vi.fn() }));

describe('flowFailure', () => {
  it('returns 409 and reports a missing revision or module', () => {
    expect(flowFailure(new MissingRevisionError('die-info', 2)).status).toBe(409);
    expect(flowFailure(new MissingModuleError('die-info')).status).toBe(409);
    expect(Sentry.captureException).toHaveBeenCalledTimes(2);
  });

  it('returns a safe 500 for anything else', () => {
    expect(flowFailure(new Error('db down')).status).toBe(500);
  });
});
