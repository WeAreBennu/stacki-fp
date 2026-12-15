// Outcome classification for a submission PATCH (#10): saved, conflict or error.

import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@/lib/db/authFetch', () => ({
  authFetch: vi.fn(),
}));

import { authFetch } from '@/lib/db/authFetch';
import { requestSubmissionUpdate } from '@/components/admin/requestSubmissionUpdate';

const latest = { id: 'sub-1', version: 5 } as any;

describe('requestSubmissionUpdate', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('PATCHes the submission with a JSON body and returns the saved row', async () => {
    vi.mocked(authFetch).mockResolvedValue({ ok: true, status: 200, json: async () => latest } as any);

    const result = await requestSubmissionUpdate('sub-1', { status: 'approved' });

    expect(result).toEqual({ kind: 'saved', submission: latest });
    expect(authFetch).toHaveBeenCalledWith('/api/submissions/sub-1', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'approved' }),
    });
  });

  it('returns a conflict with the latest row and the server message', async () => {
    vi.mocked(authFetch).mockResolvedValue({
      ok: false,
      status: 409,
      json: async () => ({ error: 'Changed elsewhere', current: latest }),
    } as any);

    expect(await requestSubmissionUpdate('sub-1', {})).toEqual({
      kind: 'conflict',
      current: latest,
      message: 'Changed elsewhere',
    });
  });

  it('falls back to a default message when a 409 carries no error text', async () => {
    vi.mocked(authFetch).mockResolvedValue({
      ok: false,
      status: 409,
      json: async () => ({ current: latest }),
    } as any);

    const result = await requestSubmissionUpdate('sub-1', {});

    expect(result).toMatchObject({ kind: 'conflict', message: 'This submission was modified since you loaded it.' });
  });

  it('returns the server error message for other failures', async () => {
    vi.mocked(authFetch).mockResolvedValue({
      ok: false,
      status: 400,
      json: async () => ({ error: 'Validation failed' }),
    } as any);

    expect(await requestSubmissionUpdate('sub-1', {})).toEqual({ kind: 'error', message: 'Validation failed', fieldErrors: {} });
  });

  it('passes on which answers were refused (#251)', async () => {
    const details = { start: { 'main.note': 'Note is required' } };
    vi.mocked(authFetch).mockResolvedValue({
      ok: false,
      status: 400,
      json: async () => ({ error: 'Validation failed', details }),
    } as any);

    expect(await requestSubmissionUpdate('sub-1', {})).toMatchObject({ kind: 'error', fieldErrors: details });
  });

  it('falls back to a generic message when a failure carries no error text', async () => {
    vi.mocked(authFetch).mockResolvedValue({ ok: false, status: 500, json: async () => ({}) } as any);

    expect(await requestSubmissionUpdate('sub-1', {})).toEqual({
      kind: 'error',
      message: 'Failed to update submission',
      fieldErrors: {},
    });
  });

  it('returns the thrown error message when the request itself fails', async () => {
    vi.mocked(authFetch).mockRejectedValue(new Error('Network down'));

    expect(await requestSubmissionUpdate('sub-1', {})).toEqual({ kind: 'error', message: 'Network down', fieldErrors: {} });
  });

  it('uses a generic message when something other than an Error is thrown', async () => {
    vi.mocked(authFetch).mockRejectedValue('boom');

    expect(await requestSubmissionUpdate('sub-1', {})).toEqual({
      kind: 'error',
      message: 'Failed to update submission',
      fieldErrors: {},
    });
  });
});
