import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AnalyticsData } from '@/lib/analytics/types';

vi.mock('@/lib/analytics/fetchAnalytics', () => ({ fetchAnalytics: vi.fn() }));
vi.mock('@/components/auth/RequireAuth', () => ({
  RequireAuth: ({ allowedRoles, children }: { allowedRoles: string[]; children: React.ReactNode }) => (
    <div data-allowed={allowedRoles.join(',')}>{children}</div>
  ),
}));

import { AnalyticsDashboard } from '@/components/admin/analytics/AnalyticsDashboard';
import { AnalyticsPage } from '@/components/admin/analytics/AnalyticsPage';
import { fetchAnalytics } from '@/lib/analytics/fetchAnalytics';

const emptyData: AnalyticsData = {
  range: '30d',
  summary: {
    submittedCount: 0,
    draftCount: 0,
    startedCount: 0,
    completionRate: null,
    averageCompletionSeconds: null,
    timedSubmissionCount: 0,
  },
  topErrors: [],
  fieldErrors: [],
  topCustomers: [],
};

const populatedData: AnalyticsData = {
  range: '30d',
  summary: {
    submittedCount: 4,
    draftCount: 1,
    startedCount: 5,
    completionRate: 80,
    averageCompletionSeconds: 900,
    timedSubmissionCount: 1,
  },
  topErrors: [{ fieldKey: 'wafer.thickness', errorMessage: 'Required', count: 3 }],
  fieldErrors: [{ fieldKey: 'wafer.thickness', count: 3, topMessage: 'Required' }],
  topCustomers: [
    { label: 'Acme Semi', companySlug: 'acme-semi', submissionCount: 3, lastSubmittedAt: '2026-12-15T10:00:00Z' },
    { label: 'Sam Lee', companySlug: null, submissionCount: 1, lastSubmittedAt: '2026-12-14T10:00:00Z' },
  ],
};

describe('AnalyticsDashboard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows a loading skeleton, then empty states when there are no records', async () => {
    let resolve!: (value: AnalyticsData) => void;
    vi.mocked(fetchAnalytics).mockReturnValueOnce(new Promise((r) => { resolve = r; }));

    render(<AnalyticsDashboard />);
    expect(screen.getByRole('status')).toHaveTextContent('Loading analytics...');

    resolve(emptyData);
    await waitFor(() => expect(screen.getByText('Not yet tracked')).toBeInTheDocument());
    expect(screen.getByText('No data')).toBeInTheDocument();
    expect(screen.getByText(/No validation errors recorded in this period/)).toBeInTheDocument();
    expect(screen.getByText(/No field-level errors recorded in this period/)).toBeInTheDocument();
    expect(screen.getByText(/No submissions in this period/)).toBeInTheDocument();
  });

  it('renders populated metrics, links companies by slug, and switches date ranges', async () => {
    const user = userEvent.setup();
    vi.mocked(fetchAnalytics)
      .mockResolvedValueOnce(populatedData)
      .mockResolvedValueOnce({ ...populatedData, range: '7d', summary: { ...populatedData.summary, timedSubmissionCount: 2 } });

    render(<AnalyticsDashboard />);
    await waitFor(() => expect(screen.getByText('80%')).toBeInTheDocument());

    expect(screen.getByText('4 of 5 started')).toBeInTheDocument();
    expect(screen.getByText('15m')).toBeInTheDocument();
    expect(screen.getByText('Based on 1 timed submission')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Acme Semi' })).toHaveAttribute('href', '/admin/companies/acme-semi');
    expect(screen.getByText('Sam Lee').tagName).toBe('TD');

    await user.click(screen.getByRole('button', { name: '7 days' }));
    expect(screen.getByRole('button', { name: '7 days' })).toHaveAttribute('aria-pressed', 'true');
    await waitFor(() => expect(screen.getByText('Based on 2 timed submissions')).toBeInTheDocument());
    expect(fetchAnalytics).toHaveBeenLastCalledWith('7d');
  });

  it('renders an alert with Retry on error and handles non-Error rejections', async () => {
    const user = userEvent.setup();
    vi.mocked(fetchAnalytics)
      .mockRejectedValueOnce(new Error('Network down'))
      .mockRejectedValueOnce('bad')
      .mockResolvedValueOnce(emptyData);

    render(<AnalyticsDashboard />);
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Network down'));

    await user.click(screen.getByRole('button', { name: 'Retry' }));
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Failed to load analytics'));

    await user.click(screen.getByRole('button', { name: 'Retry' }));
    await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument());
  });

  it('ignores stale responses and rejections from earlier requests', async () => {
    const user = userEvent.setup();
    let resolveFirst!: (value: AnalyticsData) => void;
    let rejectSecond!: (reason?: unknown) => void;
    vi.mocked(fetchAnalytics)
      .mockReturnValueOnce(new Promise((r) => { resolveFirst = r; }))
      .mockReturnValueOnce(new Promise((_, rej) => { rejectSecond = rej; }))
      .mockResolvedValueOnce({ ...populatedData, range: 'all' });

    render(<AnalyticsDashboard />);
    await user.click(screen.getByRole('button', { name: '7 days' }));
    await user.click(screen.getByRole('button', { name: 'All time' }));

    await waitFor(() => expect(screen.getByText('80%')).toBeInTheDocument());

    resolveFirst(emptyData);
    rejectSecond(new Error('stale'));
    await new Promise((r) => setTimeout(r, 0));

    expect(screen.getByText('80%')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});

describe('AnalyticsPage', () => {
  it('guards the dashboard for admins only', async () => {
    vi.mocked(fetchAnalytics).mockResolvedValueOnce(emptyData);
    const { container } = render(<AnalyticsPage />);
    expect(container.querySelector('[data-allowed="admin"]')).not.toBeNull();
    await waitFor(() => expect(screen.getByRole('heading', { level: 1, name: 'Analytics' })).toBeInTheDocument());
  });
});
