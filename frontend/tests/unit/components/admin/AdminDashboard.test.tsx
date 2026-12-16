// Unit tests for the admin dashboard: the queue, latest submissions,
// totals, health line, and the loading and error states.

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AdminDashboard } from '@/components/admin/AdminDashboard';
import type { DashboardData } from '@/lib/admin/dashboard';

const loadDashboardMock = vi.fn();
vi.mock('@/lib/admin/dashboard', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/admin/dashboard')>()),
  loadDashboard: () => loadDashboardMock(),
}));

const submission = (id: string, extra: Record<string, unknown> = {}) => ({
  id,
  user_email: `${id}@acme.example.com`,
  status: 'submitted',
  document_number: null,
  document_revision: null,
  created_at: '2026-10-21T15:00:00Z',
  ...extra,
});

const data = (overrides: Partial<DashboardData> = {}): DashboardData => ({
  users: { total: 13, active: 12 },
  submissions: {
    total: 9,
    byStatus: { submitted: 3, under_review: 1, approved: 2, rejected: 1, draft: 2 },
  },
  recent: [
    submission('11abd89a-0000', { document_number: 'FM-046', document_revision: 'B' }),
    submission('66e142a5-0000', { status: 'approved' }),
  ] as DashboardData['recent'],
  health: 'healthy',
  ...overrides,
});

describe('AdminDashboard', () => {
  beforeEach(() => {
    loadDashboardMock.mockReset();
  });

  it('shows a loading status until the numbers arrive', () => {
    loadDashboardMock.mockReturnValue(new Promise(() => {}));
    render(<AdminDashboard />);
    expect(screen.getByRole('status')).toHaveTextContent('Loading dashboard...');
    expect(screen.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeInTheDocument();
  });

  it('links each queue count to the submission list filtered by that status', async () => {
    loadDashboardMock.mockResolvedValue(data());
    render(<AdminDashboard />);

    const queue = await screen.findByRole('region', { name: 'Submission queue' });
    const links = within(queue).getAllByRole('link');
    expect(links.map((l) => l.getAttribute('href'))).toEqual([
      '/admin/submissions?status=submitted',
      '/admin/submissions?status=under_review',
      '/admin/submissions?status=approved',
      '/admin/submissions?status=rejected',
      '/admin/submissions?status=draft',
    ]);
    expect(links[0]).toHaveTextContent(/^3SubmittedWaiting for review$/);
    expect(links[1]).toHaveTextContent(/^1Under review$/);
  });

  it('does not flag the submitted queue when nothing is waiting', async () => {
    loadDashboardMock.mockResolvedValue(data({
      submissions: { total: 0, byStatus: { submitted: 0, under_review: 0, approved: 0, rejected: 0, draft: 0 } },
    }));
    render(<AdminDashboard />);
    await screen.findByRole('region', { name: 'Submission queue' });
    expect(screen.queryByText('Waiting for review')).not.toBeInTheDocument();
  });

  it('lists the latest submissions with short ID, client, document, status and date', async () => {
    loadDashboardMock.mockResolvedValue(data());
    render(<AdminDashboard />);

    const recent = await screen.findByRole('region', { name: 'Latest submissions' });
    const rows = within(recent).getAllByRole('row').slice(1);
    expect(rows).toHaveLength(2);
    const cells = within(rows[0]).getAllByRole('cell').map((c) => c.textContent);
    expect(cells).toEqual(['11abd89a', '11abd89a-0000@acme.example.com', 'FM-046 Rev B', 'Submitted', '2026-10-21']);
    expect(within(rows[1]).getAllByRole('cell')[2]).toHaveTextContent('-');
    expect(within(recent).getByRole('link', { name: 'All submissions' })).toHaveAttribute('href', '/admin/submissions');
  });

  it('says so when there are no submissions yet', async () => {
    loadDashboardMock.mockResolvedValue(data({ recent: [] }));
    render(<AdminDashboard />);
    expect(await screen.findByText('No submissions yet.')).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });

  it('shows submission and account totals, including deactivated accounts', async () => {
    loadDashboardMock.mockResolvedValue(data());
    render(<AdminDashboard />);

    const totals = await screen.findByRole('region', { name: 'Totals' });
    const value = (label: string) => within(totals).getByText(label).closest('div')!.querySelector('dd');
    expect(value('Submissions')).toHaveTextContent('9');
    expect(value('User accounts')).toHaveTextContent('13');
    expect(value('Active accounts')).toHaveTextContent('12');
    expect(value('Deactivated accounts')).toHaveTextContent('1');
    expect(within(totals).getByRole('link', { name: 'User accounts' })).toHaveAttribute('href', '/admin/users');
  });

  it.each([
    ['healthy', 'System healthy'],
    ['degraded', 'System degraded'],
    ['unhealthy', 'System unhealthy'],
  ] as const)('states %s system health in words', async (health, text) => {
    loadDashboardMock.mockResolvedValue(data({ health }));
    render(<AdminDashboard />);
    expect(await screen.findByText(text)).toBeInTheDocument();
  });

  it('shows the error with a Try again button that reloads', async () => {
    const user = userEvent.setup();
    loadDashboardMock.mockRejectedValueOnce(new Error('Failed to load users')).mockResolvedValueOnce(data());
    render(<AdminDashboard />);

    expect(await screen.findByRole('alert')).toHaveTextContent('Failed to load users');
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('region', { name: 'Submission queue' })).toBeInTheDocument();
    expect(loadDashboardMock).toHaveBeenCalledTimes(2);
  });

  it('falls back to a generic message for a non-Error failure', async () => {
    loadDashboardMock.mockRejectedValue('boom');
    render(<AdminDashboard />);
    expect(await screen.findByRole('alert')).toHaveTextContent('Failed to load the dashboard');
  });

  it('links directly to the build sheet form from the dashboard header', async () => {
    loadDashboardMock.mockResolvedValue(data());
    render(<AdminDashboard />);

    const link = await screen.findByRole('link', { name: /new build sheet/i });
    expect(link).toHaveAttribute('href', '/forms');
  });
});
