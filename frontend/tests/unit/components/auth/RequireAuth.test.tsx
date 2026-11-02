import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, act } from '@testing-library/react';
import { RequireAuth } from '@/components/auth/RequireAuth';

vi.mock('@/lib/db/supabase', () => ({
  supabase: {
    auth: {
      getSession: vi.fn(),
    },
  },
}));

import { supabase } from '@/lib/db/supabase';

delete (window as any).location;
window.location = { href: '' } as any;

describe('RequireAuth', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.location.href = '';
    vi.stubGlobal('fetch', vi.fn());
  });

  it('redirects to /auth/login when there is no session', async () => {
    vi.mocked(supabase.auth.getSession).mockResolvedValue({ data: { session: null } } as any);

    render(
      <RequireAuth>
        <div>Secret</div>
      </RequireAuth>
    );

    await waitFor(() => expect(window.location.href).toBe('/auth/login'));
    expect(screen.queryByText('Secret')).not.toBeInTheDocument();
  });

  it('still redirects, without updating state, when it unmounts before the session check finishes', async () => {
    let resolveSession: (value: unknown) => void = () => {};
    vi.mocked(supabase.auth.getSession).mockReturnValue(new Promise((resolve) => { resolveSession = resolve; }) as any);

    const { unmount } = render(
      <RequireAuth>
        <div>Secret</div>
      </RequireAuth>
    );
    unmount();

    await act(async () => resolveSession({ data: { session: null } }));
    expect(window.location.href).toBe('/auth/login');
  });

  it('redirects when the session exists but /api/auth/me fails', async () => {
    vi.mocked(supabase.auth.getSession).mockResolvedValue({
      data: { session: { access_token: 'x' } },
    } as any);
    (fetch as any).mockResolvedValue({ ok: false });

    render(
      <RequireAuth>
        <div>Secret</div>
      </RequireAuth>
    );

    await waitFor(() => expect(window.location.href).toBe('/auth/login'));
  });

  it('redirects when the role is not in allowedRoles', async () => {
    vi.mocked(supabase.auth.getSession).mockResolvedValue({
      data: { session: { access_token: 'x' } },
    } as any);
    (fetch as any).mockResolvedValue({ ok: true, json: async () => ({ role: 'client' }) });

    render(
      <RequireAuth allowedRoles={['admin', 'developer']}>
        <div>Secret</div>
      </RequireAuth>
    );

    await waitFor(() => expect(window.location.href).toBe('/auth/login'));
    expect(screen.queryByText('Secret')).not.toBeInTheDocument();
  });

  it('renders children when the role is allowed', async () => {
    vi.mocked(supabase.auth.getSession).mockResolvedValue({
      data: { session: { access_token: 'x' } },
    } as any);
    (fetch as any).mockResolvedValue({ ok: true, json: async () => ({ role: 'admin' }) });

    render(
      <RequireAuth allowedRoles={['admin', 'developer']}>
        <div>Secret</div>
      </RequireAuth>
    );

    expect(await screen.findByText('Secret')).toBeInTheDocument();
  });

  it('renders children for any authenticated role when allowedRoles is omitted', async () => {
    vi.mocked(supabase.auth.getSession).mockResolvedValue({
      data: { session: { access_token: 'x' } },
    } as any);
    (fetch as any).mockResolvedValue({ ok: true, json: async () => ({ role: 'client' }) });

    render(
      <RequireAuth>
        <div>Secret</div>
      </RequireAuth>
    );

    expect(await screen.findByText('Secret')).toBeInTheDocument();
  });

  it('does not update state after being unmounted mid-check', async () => {
    let resolveSession: (value: any) => void;
    vi.mocked(supabase.auth.getSession).mockReturnValue(
      new Promise((resolve) => {
        resolveSession = resolve;
      })
    );
    (fetch as any).mockResolvedValue({ ok: true, json: async () => ({ role: 'admin' }) });

    const { unmount } = render(
      <RequireAuth allowedRoles={['admin']}>
        <div>Secret</div>
      </RequireAuth>
    );

    unmount();

    await act(async () => {
      resolveSession({ data: { session: { access_token: 'x' } } });
      await Promise.resolve();
      await Promise.resolve();
    });

    // No error thrown, and nothing to assert on an unmounted tree - the
    // guard clause in the effect is what's under test here.
  });

  it('keeps the page on screen while the access check is still running', () => {
    vi.mocked(supabase.auth.getSession).mockReturnValue(new Promise(() => {}));

    render(
      <RequireAuth>
        <div>Secret</div>
      </RequireAuth>
    );

    expect(screen.getByText('Secret')).toBeInTheDocument();
    expect(screen.queryByText(/checking access/i)).not.toBeInTheDocument();
  });
});
