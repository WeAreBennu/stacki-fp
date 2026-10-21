import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { SiteHeader } from '@/components/layout/SiteHeader';

vi.mock('@/lib/db/supabase', () => ({
  supabase: {
    auth: {
      getSession: vi.fn(),
      signOut: vi.fn(),
    },
  },
}));

import { supabase } from '@/lib/db/supabase';

describe('SiteHeader', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders no header element while signed out, so it takes no height', async () => {
    vi.mocked(supabase.auth.getSession).mockResolvedValue({ data: { session: null } } as any);

    const { container } = render(<SiteHeader />);

    await waitFor(() => expect(supabase.auth.getSession).toHaveBeenCalled());
    expect(container.querySelector('header')).toBeNull();
  });

  it('renders a header with the Sign out button once a session exists', async () => {
    vi.mocked(supabase.auth.getSession).mockResolvedValue({
      data: { session: { access_token: 'x' } },
    } as any);

    render(<SiteHeader />);

    expect(await screen.findByRole('banner')).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: /sign out/i })).toBeInTheDocument();
  });
});
