import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SignOutButton } from '@/components/auth/SignOutButton';

vi.mock('@/lib/db/supabase', () => ({
  supabase: {
    auth: {
      signOut: vi.fn(),
    },
  },
}));

import { supabase } from '@/lib/db/supabase';

delete (window as any).location;
window.location = { href: '' } as any;

describe('SignOutButton', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.location.href = '';
  });

  it('renders a Sign out button', () => {
    render(<SignOutButton />);

    expect(screen.getByRole('button', { name: 'Sign out' })).toBeEnabled();
  });

  it('signs out and redirects to /auth/login when clicked', async () => {
    const user = userEvent.setup();
    vi.mocked(supabase.auth.signOut).mockResolvedValue({ error: null } as any);

    render(<SignOutButton />);
    await user.click(screen.getByRole('button', { name: 'Sign out' }));

    await waitFor(() => {
      expect(supabase.auth.signOut).toHaveBeenCalled();
      expect(window.location.href).toBe('/auth/login');
    });
  });

  it('shows that it is signing out and cannot be clicked twice', async () => {
    const user = userEvent.setup();
    vi.mocked(supabase.auth.signOut).mockReturnValue(new Promise(() => {}) as any);

    render(<SignOutButton />);
    await user.click(screen.getByRole('button', { name: 'Sign out' }));

    expect(screen.getByRole('button', { name: 'Signing out...' })).toBeDisabled();
    expect(supabase.auth.signOut).toHaveBeenCalledTimes(1);
  });
});
