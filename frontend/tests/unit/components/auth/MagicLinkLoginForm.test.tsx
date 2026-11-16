import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MagicLinkLoginForm } from '@/components/auth/MagicLinkLoginForm';

vi.mock('@/lib/db/supabase', () => ({
  supabase: {
    auth: {
      signInWithOtp: vi.fn(),
    },
  },
}));

import { supabase } from '@/lib/db/supabase';
const mockSignInWithOtp = supabase.auth.signInWithOtp as ReturnType<typeof vi.fn>;

describe('MagicLinkLoginForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders an email field and a send button', () => {
    render(<MagicLinkLoginForm />);

    expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /send magic link/i })).toBeInTheDocument();
  });

  it('sends a magic link for an existing account without creating a new one', async () => {
    const user = userEvent.setup();
    mockSignInWithOtp.mockResolvedValue({ data: {}, error: null });

    render(<MagicLinkLoginForm />);

    await user.type(screen.getByLabelText(/email/i), 'client@example.com');
    await user.click(screen.getByRole('button', { name: /send magic link/i }));

    await waitFor(() => {
      expect(mockSignInWithOtp).toHaveBeenCalledWith({
        email: 'client@example.com',
        options: {
          emailRedirectTo: `${window.location.origin}/auth/confirm`,
          shouldCreateUser: false,
        },
      });
    });
  });

  it('shows a confirmation message after the link is sent', async () => {
    const user = userEvent.setup();
    mockSignInWithOtp.mockResolvedValue({ data: {}, error: null });

    render(<MagicLinkLoginForm />);

    await user.type(screen.getByLabelText(/email/i), 'client@example.com');
    await user.click(screen.getByRole('button', { name: /send magic link/i }));

    await waitFor(() => {
      expect(screen.getByText(/check your email/i)).toBeInTheDocument();
    });
  });

  it.each(['otp_disabled', 'signup_disabled', 'user_not_found'])(
    'answers "check your email" when GoTrue says the address has no account (%s)',
    async (code) => {
      const user = userEvent.setup();
      mockSignInWithOtp.mockResolvedValue({ data: {}, error: { message: 'Signups not allowed for otp', code } });

      render(<MagicLinkLoginForm />);

      await user.type(screen.getByLabelText(/email/i), 'unknown@example.com');
      await user.click(screen.getByRole('button', { name: /send magic link/i }));

      expect(await screen.findByText(/check your email/i)).toBeInTheDocument();
      expect(screen.queryByText(/signups not allowed/i)).not.toBeInTheDocument();
    }
  );

  it('shows any other error, e.g. the per-address rate limit', async () => {
    const user = userEvent.setup();
    mockSignInWithOtp.mockResolvedValue({
      data: {},
      error: { message: 'you can only request this after 42 seconds', code: 'over_email_send_rate_limit' },
    });

    render(<MagicLinkLoginForm />);

    await user.type(screen.getByLabelText(/email/i), 'client@example.com');
    await user.click(screen.getByRole('button', { name: /send magic link/i }));

    expect(await screen.findByText(/after 42 seconds/i)).toBeInTheDocument();
  });

  it('uses PUBLIC_SITE_URL for the link target when it is set', async () => {
    vi.stubEnv('PUBLIC_SITE_URL', 'https://portal.example.com');
    const user = userEvent.setup();
    mockSignInWithOtp.mockResolvedValue({ data: {}, error: null });

    render(<MagicLinkLoginForm />);
    await user.type(screen.getByLabelText(/email/i), 'client@example.com');
    await user.click(screen.getByRole('button', { name: /send magic link/i }));

    await waitFor(() =>
      expect(mockSignInWithOtp).toHaveBeenCalledWith(
        expect.objectContaining({ options: expect.objectContaining({ emailRedirectTo: 'https://portal.example.com/auth/confirm' }) })
      )
    );
    vi.unstubAllEnvs();
  });

  it('handles unexpected errors gracefully', async () => {
    const user = userEvent.setup();
    mockSignInWithOtp.mockRejectedValue(new Error('Network error'));

    render(<MagicLinkLoginForm />);

    await user.type(screen.getByLabelText(/email/i), 'client@example.com');
    await user.click(screen.getByRole('button', { name: /send magic link/i }));

    await waitFor(() => {
      expect(screen.getByText(/network error/i)).toBeInTheDocument();
    });
  });

  it('falls back to a generic message when a non-Error is thrown', async () => {
    const user = userEvent.setup();
    mockSignInWithOtp.mockRejectedValue('offline');

    render(<MagicLinkLoginForm />);

    await user.type(screen.getByLabelText(/email/i), 'client@example.com');
    await user.click(screen.getByRole('button', { name: /send magic link/i }));

    await waitFor(() => {
      expect(screen.getByText(/an error occurred/i)).toBeInTheDocument();
    });
  });

  it('disables the form while sending', async () => {
    const user = userEvent.setup();
    mockSignInWithOtp.mockImplementation(
      () => new Promise((resolve) => setTimeout(() => resolve({ data: {}, error: null }), 100))
    );

    render(<MagicLinkLoginForm />);

    await user.type(screen.getByLabelText(/email/i), 'client@example.com');
    await user.click(screen.getByRole('button', { name: /send magic link/i }));

    expect(screen.getByRole('button', { name: /sending/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/email/i)).toBeDisabled();
  });
});
