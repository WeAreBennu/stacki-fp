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

  it('shows the generic answer after the link is sent', async () => {
    const user = userEvent.setup();
    mockSignInWithOtp.mockResolvedValue({ data: {}, error: null });

    render(<MagicLinkLoginForm />);

    await user.type(screen.getByLabelText(/email/i), 'client@example.com');
    await user.click(screen.getByRole('button', { name: /send magic link/i }));

    expect(await screen.findByText('If that email has an account, a link is on its way.')).toBeInTheDocument();
  });

  // No account enumeration: an unknown address, signups off, and the rate
  // limit only an existing address can hit all read exactly like a success.
  it.each([
    ['no account (otp_disabled)', { message: 'Signups not allowed for otp', code: 'otp_disabled', status: 422, name: 'AuthApiError' }],
    ['signups off', { message: 'Signups not allowed for this instance', code: 'signup_disabled', status: 422, name: 'AuthApiError' }],
    ['the per-address rate limit', { message: 'you can only request this after 42 seconds', code: 'over_email_send_rate_limit', status: 429, name: 'AuthApiError' }],
    ['any other 4xx', { message: 'Bad request', status: 400, name: 'AuthApiError' }],
  ])('answers the same for %s and shows nothing from GoTrue', async (_label, error) => {
    const user = userEvent.setup();
    mockSignInWithOtp.mockResolvedValue({ data: {}, error });

    render(<MagicLinkLoginForm />);
    await user.type(screen.getByLabelText(/email/i), 'someone@example.com');
    await user.click(screen.getByRole('button', { name: /send magic link/i }));

    expect(await screen.findByText('If that email has an account, a link is on its way.')).toBeInTheDocument();
    expect(screen.queryByText(error.message)).not.toBeInTheDocument();
    expect(screen.queryByRole('alert', { name: /error/i })).not.toBeInTheDocument();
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

  it.each([
    ['a thrown Error', () => mockSignInWithOtp.mockRejectedValue(new Error('Network error'))],
    ['a thrown non-Error', () => mockSignInWithOtp.mockRejectedValue('offline')],
  ])('shows a connection error for %s', async (_label, arrange) => {
    arrange();
    const user = userEvent.setup();
    render(<MagicLinkLoginForm />);

    await user.type(screen.getByLabelText(/email/i), 'client@example.com');
    await user.click(screen.getByRole('button', { name: /send magic link/i }));

    expect(await screen.findByText(/Could not send the link/)).toBeInTheDocument();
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
