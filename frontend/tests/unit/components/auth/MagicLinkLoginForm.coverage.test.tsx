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

describe('MagicLinkLoginForm (coverage)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows the Supabase error message and keeps the form usable', async () => {
    const user = userEvent.setup();
    mockSignInWithOtp.mockResolvedValue({ data: {}, error: { message: 'Signups not allowed' } });

    render(<MagicLinkLoginForm />);
    await user.type(screen.getByLabelText(/email/i), 'nobody@example.com');
    await user.click(screen.getByRole('button', { name: /send magic link/i }));

    expect(await screen.findByText('Signups not allowed')).toBeInTheDocument();
    expect(screen.queryByText(/check your email/i)).toBeNull();
    expect(screen.getByRole('button', { name: /send magic link/i })).toBeEnabled();
    expect(screen.getByLabelText(/email/i)).toBeEnabled();
  });

  it('shows the thrown Error message when the request throws', async () => {
    const user = userEvent.setup();
    mockSignInWithOtp.mockRejectedValue(new Error('Network down'));

    render(<MagicLinkLoginForm />);
    await user.type(screen.getByLabelText(/email/i), 'a@b.co');
    await user.click(screen.getByRole('button', { name: /send magic link/i }));

    expect(await screen.findByText('Network down')).toBeInTheDocument();
  });

  it('falls back to a generic message when a non-Error is thrown', async () => {
    const user = userEvent.setup();
    mockSignInWithOtp.mockRejectedValue('weird');

    render(<MagicLinkLoginForm />);
    await user.type(screen.getByLabelText(/email/i), 'a@b.co');
    await user.click(screen.getByRole('button', { name: /send magic link/i }));

    expect(await screen.findByText('An error occurred')).toBeInTheDocument();
  });

  it('replaces the form with a confirmation once the link is sent', async () => {
    const user = userEvent.setup();
    mockSignInWithOtp.mockResolvedValue({ data: {}, error: null });

    render(<MagicLinkLoginForm />);
    await user.type(screen.getByLabelText(/email/i), 'ok@example.com');
    await user.click(screen.getByRole('button', { name: /send magic link/i }));

    expect(await screen.findByText('Check your email for a sign-in link.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /send magic link/i })).toBeNull();
    await waitFor(() => expect(mockSignInWithOtp).toHaveBeenCalledTimes(1));
  });

  it('disables the controls and shows progress while the request is pending', async () => {
    const user = userEvent.setup();
    let resolve: (v: unknown) => void = () => {};
    mockSignInWithOtp.mockReturnValue(new Promise((r) => { resolve = r; }));

    render(<MagicLinkLoginForm />);
    await user.type(screen.getByLabelText(/email/i), 'slow@example.com');
    await user.click(screen.getByRole('button', { name: /send magic link/i }));

    expect(await screen.findByRole('button', { name: 'Sending...' })).toBeDisabled();
    expect(screen.getByLabelText(/email/i)).toBeDisabled();
    resolve({ data: {}, error: null });
    expect(await screen.findByText('Check your email for a sign-in link.')).toBeInTheDocument();
  });
});
