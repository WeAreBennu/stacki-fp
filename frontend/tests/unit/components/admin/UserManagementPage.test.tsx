import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { UserManagementPage } from '@/components/admin/UserManagementPage';

vi.mock('@/components/admin/UserManagement', () => ({
  UserManagement: () => <div>Real user management</div>,
}));

vi.mock('@/lib/db/supabase', () => ({
  supabase: {
    auth: {
      getSession: vi.fn().mockResolvedValue({ data: { session: { access_token: 'x' } } }),
    },
  },
}));

describe('UserManagementPage', () => {
  it('renders UserManagement once the admin/developer guard passes', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: true, json: async () => ({ role: 'admin' }) })
    );

    render(<UserManagementPage />);

    expect(await screen.findByText('Real user management')).toBeInTheDocument();
  });
});
