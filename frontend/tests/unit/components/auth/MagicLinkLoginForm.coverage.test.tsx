import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MAGIC_LINK_SENT_MESSAGE, MagicLinkLoginForm } from '@/components/auth/MagicLinkLoginForm';

vi.mock('@/lib/db/supabase', () => ({
  supabase: {
    auth: {
      signInWithOtp: vi.fn(),
    },
  },
}));

import { supabase } from '@/lib/db/supabase';
const mockSignInWithOtp = supabase.auth.signInWithOtp as ReturnType<typeof vi.fn>;

const SEND_FAILED = 'Could not send the link. Check your connection and try again.';

async function submit(email = 'a@b.co') {
  const user = userEvent.setup();
  render(<MagicLinkLoginForm />);
  await user.type(screen.getByLabelText(/email/i), email);
  await user.click(screen.getByRole('button', { name: /send magic link/i }));
}

describe('MagicLinkLoginForm (coverage)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows a server error (5xx) without GoTrue wording, and keeps the form usable', async () => {
    mockSignInWithOtp.mockResolvedValue({ data: {}, error: { message: 'Database error', status: 500, name: 'AuthApiError' } });
    await submit('nobody@example.com');

    expect(await screen.findByText(SEND_FAILED)).toBeInTheDocument();
    expect(screen.queryByText(MAGIC_LINK_SENT_MESSAGE)).toBeNull();
    expect(screen.getByRole('button', { name: /send magic link/i })).toBeEnabled();
    expect(screen.getByLabelText(/email/i)).toBeEnabled();
  });

  it('shows a network error', async () => {
    mockSignInWithOtp.mockResolvedValue({ data: {}, error: { message: 'Failed to fetch', status: 0, name: 'AuthRetryableFetchError' } });
    await submit();
    expect(await screen.findByText(SEND_FAILED)).toBeInTheDocument();
  });

  it('shows the same failure when the request throws', async () => {
    mockSignInWithOtp.mockRejectedValue(new Error('Network down'));
    await submit();
    expect(await screen.findByText(SEND_FAILED)).toBeInTheDocument();
  });

  it('replaces the form with the generic answer once the request is accepted', async () => {
    mockSignInWithOtp.mockResolvedValue({ data: {}, error: null });
    await submit('ok@example.com');

    expect(await screen.findByText(MAGIC_LINK_SENT_MESSAGE)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /send magic link/i })).toBeNull();
    await waitFor(() => expect(mockSignInWithOtp).toHaveBeenCalledTimes(1));
  });

  it('disables the controls and shows progress while the request is pending', async () => {
    let resolve: (v: unknown) => void = () => {};
    mockSignInWithOtp.mockReturnValue(new Promise((r) => { resolve = r; }));
    await submit('slow@example.com');

    expect(await screen.findByRole('button', { name: 'Sending...' })).toBeDisabled();
    expect(screen.getByLabelText(/email/i)).toBeDisabled();
    resolve({ data: {}, error: null });
    expect(await screen.findByText(MAGIC_LINK_SENT_MESSAGE)).toBeInTheDocument();
  });
});
