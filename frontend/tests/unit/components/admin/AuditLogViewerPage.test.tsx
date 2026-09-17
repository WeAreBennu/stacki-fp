import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { AuditLogViewerPage } from '@/components/admin/AuditLogViewerPage';

vi.mock('@/components/admin/AuditLogViewer', () => ({
  AuditLogViewer: () => <div>Real audit log</div>,
}));

vi.mock('@/lib/db/supabase', () => ({
  supabase: {
    auth: {
      getSession: vi.fn().mockResolvedValue({ data: { session: { access_token: 'x' } } }),
    },
  },
}));

describe('AuditLogViewerPage', () => {
  it('renders AuditLogViewer once the admin/developer guard passes', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: true, json: async () => ({ role: 'admin' }) })
    );

    render(<AuditLogViewerPage />);

    expect(await screen.findByText('Real audit log')).toBeInTheDocument();
  });
});
