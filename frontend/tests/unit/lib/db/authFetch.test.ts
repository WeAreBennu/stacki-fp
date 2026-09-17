import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@/lib/db/supabase', () => ({
  supabase: {
    auth: {
      getSession: vi.fn(),
    },
  },
}));

import { authFetch } from '@/lib/db/authFetch';
import { supabase } from '@/lib/db/supabase';

describe('authFetch', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true }));
  });

  it('attaches a bearer token when a session exists', async () => {
    vi.mocked(supabase.auth.getSession).mockResolvedValue({
      data: { session: { access_token: 'test-token' } },
    } as any);

    await authFetch('/api/users');

    const [, options] = (fetch as any).mock.calls[0];
    expect(new Headers(options.headers).get('Authorization')).toBe('Bearer test-token');
  });

  it('makes the request without an Authorization header when there is no session', async () => {
    vi.mocked(supabase.auth.getSession).mockResolvedValue({ data: { session: null } } as any);

    await authFetch('/api/users');

    const [, options] = (fetch as any).mock.calls[0];
    expect(new Headers(options.headers).has('Authorization')).toBe(false);
  });

  it('preserves other fetch options like method and existing headers', async () => {
    vi.mocked(supabase.auth.getSession).mockResolvedValue({
      data: { session: { access_token: 'test-token' } },
    } as any);

    await authFetch('/api/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{}',
    });

    const [url, options] = (fetch as any).mock.calls[0];
    expect(url).toBe('/api/users');
    expect(options.method).toBe('POST');
    expect(options.body).toBe('{}');
    const headers = new Headers(options.headers);
    expect(headers.get('Content-Type')).toBe('application/json');
    expect(headers.get('Authorization')).toBe('Bearer test-token');
  });
});
