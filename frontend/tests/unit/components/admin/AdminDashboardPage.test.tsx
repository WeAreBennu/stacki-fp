import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { AdminDashboardPage } from '@/components/admin/AdminDashboardPage';

vi.mock('@/components/admin/AdminDashboard', () => ({
  AdminDashboard: () => <div>Real dashboard</div>,
}));

vi.mock('@/lib/db/supabase', () => ({
  supabase: {
    auth: {
      getSession: vi.fn().mockResolvedValue({ data: { session: { access_token: 'x' } } }),
    },
  },
}));

describe('AdminDashboardPage', () => {
  it('renders AdminDashboard once the admin/developer guard passes', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: true, json: async () => ({ role: 'developer' }) })
    );

    render(<AdminDashboardPage />);

    expect(await screen.findByText('Real dashboard')).toBeInTheDocument();
  });
});
