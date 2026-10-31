// A failed list fetch shows an inline error above the results, keeps the
// filters usable, is cleared by the next successful fetch, and can be
// retried without reloading (#104).

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SubmissionList } from '@/components/admin/SubmissionList';
import { clearPageCache } from '@/lib/layout/pageCache';

const submission = (id: string) => ({
  id: `${id}-0000-0000-0000-000000000000`,
  user_id: 'user-1',
  user_email: `${id}@example.com`,
  user_role: 'client',
  status: 'submitted',
  form_data: {},
  reviewed_by: null,
  review_notes: null,
  reviewer_email: null,
  created_at: '2026-09-15T10:00:00Z',
  updated_at: '2026-09-15T10:00:00Z',
  submitted_at: '2026-09-15T10:00:00Z',
});

const page = (submissions: unknown[]) => ({
  ok: true,
  json: async () => ({ submissions, total: submissions.length, page: 1, limit: 50, totalPages: 1 }),
});

const failed = { ok: false, json: async () => ({}) };

describe('SubmissionList fetch errors', () => {
  beforeEach(() => {
    global.fetch = vi.fn();
    clearPageCache();
  });

  it('keeps the filters on screen when a refetch fails', async () => {
    (global.fetch as any).mockResolvedValueOnce(page([submission('a')])).mockResolvedValueOnce(failed);

    render(<SubmissionList />);
    expect(await screen.findByText('a@example.com')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'approved' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Failed to fetch submissions');
    expect(screen.getByRole('button', { name: 'Export CSV' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'approved' })).toBeInTheDocument();
  });

  it('clears the error on the next successful fetch', async () => {
    (global.fetch as any)
      .mockResolvedValueOnce(page([]))
      .mockResolvedValueOnce(failed)
      .mockResolvedValueOnce(page([submission('b')]));

    render(<SubmissionList />);
    expect(await screen.findByText(/^No submissions (yet|match)$/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'approved' }));
    expect(await screen.findByRole('alert')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'draft' }));
    expect(await screen.findByText('b@example.com')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('retries the same request from the Retry button', async () => {
    (global.fetch as any).mockResolvedValueOnce(failed).mockResolvedValueOnce(page([submission('c')]));

    render(<SubmissionList />);
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));

    expect(await screen.findByText('c@example.com')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(global.fetch).toHaveBeenCalledTimes(2);
  });
});
