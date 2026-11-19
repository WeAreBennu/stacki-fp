import { describe, it, expect, vi } from 'vitest';
import { saveOwnAccount } from '@/lib/users/saveOwnAccount';

const reply = (body: unknown, ok = true) => ({ ok, json: async () => body });
const body = { first_name: 'Ada', last_name: 'Lovelace', company_name: 'Acme', job_title: null };

describe('saveOwnAccount', () => {
  it('PUTs the fields as JSON to /api/profile and returns the reply', async () => {
    const fetcher = vi.fn().mockResolvedValue(reply({ ...body, home: '/forms' }));
    expect(await saveOwnAccount(body, fetcher)).toEqual({ ok: true, reply: { ...body, home: '/forms' } });
    expect(fetcher).toHaveBeenCalledWith('/api/profile', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  });

  it('returns the field errors the server sends', async () => {
    const fetcher = vi.fn().mockResolvedValue(reply({ error: 'Validation failed', details: { first_name: 'First name is required' } }, false));
    expect(await saveOwnAccount(body, fetcher)).toEqual({ ok: false, details: { first_name: 'First name is required' } });
  });

  it('returns no details when the server gives none', async () => {
    const fetcher = vi.fn().mockResolvedValue(reply({ error: 'An unexpected error occurred.' }, false));
    expect(await saveOwnAccount(body, fetcher)).toEqual({ ok: false, details: null });
  });

  it('treats a network failure or an unreadable reply as a failed save', async () => {
    expect(await saveOwnAccount(body, vi.fn().mockRejectedValue(new Error('offline')))).toEqual({ ok: false, details: null });
    const broken = { ok: false, json: async () => { throw new Error('not json'); } };
    expect(await saveOwnAccount(body, vi.fn().mockResolvedValue(broken))).toEqual({ ok: false, details: null });
  });
});
