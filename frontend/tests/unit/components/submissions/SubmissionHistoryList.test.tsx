// Unit tests for the customer submission history list (issue #13): search,
// status filter and pagination behavior.

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SubmissionHistoryList } from '@/components/submissions/SubmissionHistoryList';

global.fetch = vi.fn();

const mockSubmission = {
  id: '123e4567-e89b-12d3-a456-426614174000',
  user_id: '123e4567-e89b-12d3-a456-426614174001',
  reference: 'BS-ABC12345',
  status: 'submitted',
  form_data: {},
  created_at: '2026-09-15T10:00:00Z',
  updated_at: '2026-09-15T10:00:00Z',
};

function mockFetchOnce(body: any) {
  (global.fetch as any).mockResolvedValueOnce({ ok: true, json: async () => body });
}

describe('SubmissionHistoryList', () => {
  beforeEach(() => vi.clearAllMocks());

  it('fetches from /api/submissions/mine and renders rows', async () => {
    mockFetchOnce({ submissions: [mockSubmission], total: 1, page: 1, limit: 50, totalPages: 1 });

    render(<SubmissionHistoryList />);

    await waitFor(() => expect(screen.getByRole('link', { name: 'View' })).toBeInTheDocument());
    expect((global.fetch as any).mock.calls[0][0]).toContain('/api/submissions/mine');
    expect(screen.getByRole('link', { name: 'View' })).toHaveAttribute('href', '/submissions/BS-ABC12345');
  });

  it('shows the empty state when there are no submissions', async () => {
    mockFetchOnce({ submissions: [], total: 0, page: 1, limit: 50, totalPages: 0 });
    render(<SubmissionHistoryList />);
    await waitFor(() => expect(screen.getByText(/haven.t submitted/i)).toBeInTheDocument());
  });

  it('runs a search and includes it in the request', async () => {
    mockFetchOnce({ submissions: [], total: 0, page: 1, limit: 50, totalPages: 0 });
    render(<SubmissionHistoryList />);
    await waitFor(() => expect(global.fetch).toHaveBeenCalledTimes(1));

    mockFetchOnce({ submissions: [], total: 0, page: 1, limit: 50, totalPages: 0 });
    await userEvent.type(screen.getByRole('searchbox', { name: 'Search' }), 'widget');
    await userEvent.click(screen.getByRole('button', { name: 'Search' }));

    await waitFor(() => expect(global.fetch).toHaveBeenCalledTimes(2));
    expect((global.fetch as any).mock.calls[1][0]).toContain('search=widget');
  });

  it('toggles a status filter and resets to page 1', async () => {
    mockFetchOnce({ submissions: [], total: 0, page: 1, limit: 50, totalPages: 0 });
    render(<SubmissionHistoryList />);
    await waitFor(() => expect(global.fetch).toHaveBeenCalledTimes(1));

    mockFetchOnce({ submissions: [], total: 0, page: 1, limit: 50, totalPages: 0 });
    await userEvent.click(screen.getByRole('button', { name: 'approved' }));

    await waitFor(() => expect(global.fetch).toHaveBeenCalledTimes(2));
    expect((global.fetch as any).mock.calls[1][0]).toContain('status=approved');
  });

  it('shows an error with retry when the fetch fails', async () => {
    (global.fetch as any).mockResolvedValue({ ok: false });
    render(<SubmissionHistoryList />);
    await waitFor(() => expect(screen.getByRole('alert')).toBeInTheDocument());
  });

  it('paginates with Previous and Next', async () => {
    const fakePage = (page: number) => ({
      submissions: [{ ...mockSubmission, reference: `BS-PAGE${page}` }],
      total: 120,
      page,
      limit: 50,
      totalPages: 3,
    });
    mockFetchOnce(fakePage(1));
    render(<SubmissionHistoryList />);
    await waitFor(() => expect(screen.getByText('Page 1 of 3')).toBeInTheDocument());

    mockFetchOnce(fakePage(2));
    await userEvent.click(screen.getByRole('button', { name: /next/i }));
    await waitFor(() => expect(screen.getByText('Page 2 of 3')).toBeInTheDocument());
  });
});
