import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SignOutButton } from '@/components/auth/SignOutButton';

vi.mock('@/lib/db/supabase', () => ({
  supabase: {
    auth: {
      getSession: vi.fn(),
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

  it('renders nothing when there is no active session', async () => {
    vi.mocked(supabase.auth.getSession).mockResolvedValue({ data: { session: null } } as any);

    const { container } = render(<SignOutButton />);

    await waitFor(() => expect(container).toBeEmptyDOMElement());
  });

  it('renders a Sign out button when a session exists', async () => {
    vi.mocked(supabase.auth.getSession).mockResolvedValue({
      data: { session: { access_token: 'x' } },
    } as any);

    render(<SignOutButton />);

    expect(await screen.findByRole('button', { name: /sign out/i })).toBeInTheDocument();
  });

  it('signs out and redirects to /auth/login when clicked', async () => {
    const user = userEvent.setup();
    vi.mocked(supabase.auth.getSession).mockResolvedValue({
      data: { session: { access_token: 'x' } },
    } as any);
    vi.mocked(supabase.auth.signOut).mockResolvedValue({ error: null } as any);

    render(<SignOutButton />);

    await user.click(await screen.findByRole('button', { name: /sign out/i }));

    await waitFor(() => {
      expect(supabase.auth.signOut).toHaveBeenCalled();
      expect(window.location.href).toBe('/auth/login');
    });
  });
});
