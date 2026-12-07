import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PasswordLoginForm } from '@/components/auth/PasswordLoginForm';

vi.mock('@/lib/db/supabase', () => ({
  supabase: {
    auth: {
      signInWithPassword: vi.fn(),
      signOut: vi.fn(),
    },
  },
}));

vi.mock('@/lib/auth/redirectAfterSignIn', () => ({
  redirectAfterSignIn: vi.fn(),
}));

import { supabase } from '@/lib/db/supabase';
import { redirectAfterSignIn } from '@/lib/auth/redirectAfterSignIn';

const mockSignIn = supabase.auth.signInWithPassword as ReturnType<typeof vi.fn>;
const mockRedirect = redirectAfterSignIn as ReturnType<typeof vi.fn>;

async function submit(email: string, password: string) {
  const user = userEvent.setup();
  render(<PasswordLoginForm />);
  await user.type(screen.getByLabelText('Email'), email);
  await user.type(screen.getByLabelText('Password'), password);
  await user.click(screen.getByRole('button', { name: 'Sign in' }));
}

describe('PasswordLoginForm (coverage)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('links to the forgot-password page', () => {
    render(<PasswordLoginForm />);
    expect(screen.getByRole('link', { name: 'Forgot your password?' })).toHaveAttribute('href', '/auth/forgot-password');
  });

  it('does nothing visible when Supabase returns no user and no error', async () => {
    mockSignIn.mockResolvedValue({ data: { user: null }, error: null });

    await submit('staff@example.com', 'pw');

    expect(mockSignIn).toHaveBeenCalledWith({ email: 'staff@example.com', password: 'pw' });
    expect(mockRedirect).not.toHaveBeenCalled();
    expect(screen.queryByText(/^Signed in. Opening/)).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeEnabled();
  });

  it('shows the thrown Error message when sign-in throws', async () => {
    mockSignIn.mockRejectedValue(new Error('Auth server unreachable'));

    await submit('staff@example.com', 'pw');

    expect(await screen.findByText('Auth server unreachable')).toBeInTheDocument();
  });

  it('shows the generic message when a non-Error is thrown', async () => {
    mockSignIn.mockRejectedValue({ code: 500 });

    await submit('staff@example.com', 'pw');

    expect(await screen.findByText('Could not sign in. Check your connection and try again. If it keeps happening, contact your QP program manager.')).toBeInTheDocument();
  });
});
