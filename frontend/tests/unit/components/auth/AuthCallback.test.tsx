import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { AuthCallback } from '@/components/auth/AuthCallback';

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

describe('AuthCallback', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.location.href = '';
    vi.stubGlobal('fetch', vi.fn());
  });

  it('shows an error when the link is invalid or expired', async () => {
    vi.mocked(supabase.auth.getSession).mockResolvedValue({
      data: { session: null },
      error: null,
    } as any);

    render(<AuthCallback />);

    expect(await screen.findByText(/invalid or expired/i)).toBeInTheDocument();
    // PKCE: a magic link only completes in the browser that requested it.
    expect(screen.getByText(/same browser/i)).toBeInTheDocument();
  });

  it('shows an error when the account cannot be verified', async () => {
    vi.mocked(supabase.auth.getSession).mockResolvedValue({
      data: { session: { access_token: 'x' } },
      error: null,
    } as any);
    (fetch as any).mockResolvedValue({ ok: false });

    render(<AuthCallback />);

    expect(await screen.findByText(/could not verify your account/i)).toBeInTheDocument();
  });

  it('redirects an admin to /admin/users', async () => {
    vi.mocked(supabase.auth.getSession).mockResolvedValue({
      data: { session: { access_token: 'x' } },
      error: null,
    } as any);
    (fetch as any).mockResolvedValue({ ok: true, json: async () => ({ role: 'admin' }) });

    render(<AuthCallback />);

    await waitFor(() => expect(window.location.href).toBe('/admin/users'));
  });

  it('redirects a client with a completed account to /forms (their available-forms list)', async () => {
    vi.mocked(supabase.auth.getSession).mockResolvedValue({
      data: { session: { access_token: 'x' } },
      error: null,
    } as any);
    (fetch as any).mockResolvedValue({ ok: true, json: async () => ({ role: 'client', profileComplete: true }) });

    render(<AuthCallback />);

    await waitFor(() => expect(window.location.href).toBe('/forms'));
  });

  it('sends a new client to the account page (/auth/signup) first', async () => {
    vi.mocked(supabase.auth.getSession).mockResolvedValue({
      data: { session: { access_token: 'x' } },
      error: null,
    } as any);
    (fetch as any).mockResolvedValue({ ok: true, json: async () => ({ role: 'client', profileComplete: false }) });

    render(<AuthCallback />);

    await waitFor(() => expect(window.location.href).toBe('/auth/signup'));
  });

  it('shows a signing-in indicator initially', () => {
    vi.mocked(supabase.auth.getSession).mockReturnValue(new Promise(() => {}));

    render(<AuthCallback />);

    expect(screen.getByText(/signing you in/i)).toBeInTheDocument();
  });
});
