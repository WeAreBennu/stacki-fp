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
          emailRedirectTo: expect.stringContaining('/auth/callback'),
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

  it('shows an error when the email has no account', async () => {
    const user = userEvent.setup();
    mockSignInWithOtp.mockResolvedValue({
      data: {},
      error: { message: 'Signups not allowed for otp' },
    });

    render(<MagicLinkLoginForm />);

    await user.type(screen.getByLabelText(/email/i), 'unknown@example.com');
    await user.click(screen.getByRole('button', { name: /send magic link/i }));

    await waitFor(() => {
      expect(screen.getByText(/signups not allowed for otp/i)).toBeInTheDocument();
    });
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
