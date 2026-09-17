import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { SubmissionListPage } from '@/components/admin/SubmissionListPage';

vi.mock('@/components/admin/SubmissionList', () => ({
  SubmissionList: () => <div>Real submissions</div>,
}));

vi.mock('@/lib/db/supabase', () => ({
  supabase: {
    auth: {
      getSession: vi.fn().mockResolvedValue({ data: { session: { access_token: 'x' } } }),
    },
  },
}));

describe('SubmissionListPage', () => {
  it('renders SubmissionList once the admin/developer guard passes', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: true, json: async () => ({ role: 'admin' }) })
    );

    render(<SubmissionListPage />);

    expect(await screen.findByText('Real submissions')).toBeInTheDocument();
  });
});
