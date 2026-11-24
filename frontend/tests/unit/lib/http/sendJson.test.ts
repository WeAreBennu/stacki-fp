import { describe, it, expect, vi } from 'vitest';
import { sendJson } from '@/lib/http/sendJson';

const reply = (body: unknown, ok = true) => ({ ok, json: async () => body });

describe('sendJson', () => {
  it('sends the body as JSON and returns the reply', async () => {
    const fetcher = vi.fn().mockResolvedValue(reply({ message: 'ok' }));
    expect(await sendJson('/api/x', 'POST', { a: 1 }, fetcher)).toEqual({ ok: true, reply: { message: 'ok' } });
    expect(fetcher).toHaveBeenCalledWith('/api/x', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ a: 1 }),
    });
  });

  it('returns the field errors of a refusal', async () => {
    const fetcher = vi.fn().mockResolvedValue(reply({ error: 'Validation failed', details: { email: 'bad' } }, false));
    expect(await sendJson('/api/x', 'PUT', {}, fetcher)).toEqual({ ok: false, details: { email: 'bad' } });
  });

  it('has no details for a refusal without them, an unreadable body, or a network error', async () => {
    expect(await sendJson('/api/x', 'PUT', {}, vi.fn().mockResolvedValue(reply({ error: 'x' }, false)))).toEqual({ ok: false, details: null });
    const unreadable = { ok: false, json: async () => { throw new Error('not json'); } };
    expect(await sendJson('/api/x', 'PUT', {}, vi.fn().mockResolvedValue(unreadable))).toEqual({ ok: false, details: null });
    expect(await sendJson('/api/x', 'PUT', {}, vi.fn().mockRejectedValue(new TypeError('offline')))).toEqual({ ok: false, details: null });
  });
});
