import { beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

const { logError, captureException } = vi.hoisted(() => ({ logError: vi.fn(), captureException: vi.fn() }));
vi.mock('@/lib/logging/logger', () => ({ logger: { error: logError } }));
vi.mock('@sentry/astro', () => ({ captureException }));

import { apiError, apiJson, internalError, invalidRequest, submissionNotFound } from '@/lib/publicApi/responses';
import { parseListQuery } from '@/lib/publicApi/listQuery';
import { apiErrorSchema } from '@/lib/publicApi/schemas';

beforeEach(() => vi.clearAllMocks());

describe('public API responses', () => {
  it('sends JSON that is never cached', async () => {
    const response = apiJson({ a: 1 }, 201);
    expect(response.status).toBe(201);
    expect(response.headers.get('Content-Type')).toBe('application/json');
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(await response.json()).toEqual({ a: 1 });
  });

  it('wraps every error in the same envelope', async () => {
    const body = await apiError(404, 'not_found', 'Nope').json();
    expect(apiErrorSchema.parse(body)).toEqual({ error: { code: 'not_found', message: 'Nope' } });
    expect((await submissionNotFound().json()).error.code).toBe('not_found');
  });

  it('turns validation issues into one invalid_request message', async () => {
    const pathed = z.object({ limit: z.number() }).safeParse({ limit: 'x' });
    const bare = z.number().safeParse('x');
    const one = await invalidRequest(pathed.error!).json();
    expect(one.error.code).toBe('invalid_request');
    expect(one.error.message).toMatch(/^limit: /);
    expect((await invalidRequest(bare.error!).json()).error.message).not.toContain(':  ');
  });

  it('logs an unexpected error and never echoes it', async () => {
    const response = internalError(new Error('relation "secret_table" does not exist'));
    expect(response.status).toBe(500);
    expect(JSON.stringify(await response.json())).not.toContain('secret_table');
    expect(logError).toHaveBeenCalledWith('Public API request failed', { error: 'relation "secret_table" does not exist' });
    expect(captureException).toHaveBeenCalled();
    internalError('plain');
    expect(logError).toHaveBeenLastCalledWith('Public API request failed', { error: 'plain' });
  });
});

describe('parseListQuery', () => {
  const parse = (query: string) => parseListQuery(new URLSearchParams(query));

  it('defaults to the first page of 50', () => {
    expect(parse('').data).toEqual({ page: 1, limit: 50 });
  });

  it('reads comma-separated statuses, updated_since, page and limit', () => {
    expect(parse('status=submitted, approved&updated_since=2026-12-01T00:00:00%2B01:00&page=3&limit=100').data).toEqual({
      status: ['submitted', 'approved'],
      updated_since: '2026-12-01T00:00:00+01:00',
      page: 3,
      limit: 100,
    });
    expect(parse('status=,').data).toEqual({ page: 1, limit: 50 });
  });

  it('refuses an unknown status, a bad date, and a page or limit out of range', () => {
    for (const query of ['status=archived', 'updated_since=yesterday', 'page=0', 'limit=101', 'limit=abc']) {
      expect(parse(query).success).toBe(false);
    }
  });
});
