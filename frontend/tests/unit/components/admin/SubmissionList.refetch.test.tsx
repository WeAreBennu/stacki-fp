// Refetch behavior when status filters change: the page must not unmount
// into the full-page loading state, and a slow earlier response must not
// overwrite a newer one.

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SubmissionList } from '@/components/admin/SubmissionList';
import { clearPageCache } from '@/lib/layout/pageCache';

const submission = (id: string, status: string) => ({
  id: `${id}-0000-0000-0000-000000000000`,
  user_id: 'user-1',
  user_email: `${id}@example.com`,
  user_role: 'client',
  status,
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

function deferred() {
  let resolve!: (value: unknown) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise((res, rej) => { resolve = res; reject = rej; });
  return { promise, resolve, reject };
}

const flush = () => new Promise(r => setTimeout(r, 0));

describe('SubmissionList refetching', () => {
  beforeEach(() => {
    global.fetch = vi.fn();
    clearPageCache();
    window.history.replaceState(null, '', '/admin/submissions');
  });

  it('keeps the filters on screen while refetching after an empty result', async () => {
    const pending = deferred();
    (global.fetch as any)
      .mockResolvedValueOnce(page([]))
      .mockReturnValueOnce(pending.promise);

    render(<SubmissionList />);
    expect(await screen.findByText(/^No submissions (yet|match)$/)).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'submitted' }));

    expect(screen.queryByText('Loading submissions...')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'submitted' })).toBeInTheDocument();

    pending.resolve(page([submission('a', 'submitted')]));
    expect(await screen.findByText('a@example.com')).toBeInTheDocument();
  });

  it('ignores a slow earlier response that arrives after a newer one', async () => {
    const slow = deferred();
    (global.fetch as any)
      .mockResolvedValueOnce(page([submission('initial', 'draft')]))
      .mockReturnValueOnce(slow.promise)
      .mockResolvedValueOnce(page([submission('newer', 'approved')]));

    render(<SubmissionList />);
    expect(await screen.findByText('initial@example.com')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'draft' }));
    await userEvent.click(screen.getByRole('button', { name: 'approved' }));
    expect(await screen.findByText('newer@example.com')).toBeInTheDocument();

    slow.resolve(page([submission('stale', 'draft')]));
    await flush();

    expect(screen.queryByText('stale@example.com')).not.toBeInTheDocument();
    expect(screen.getByText('newer@example.com')).toBeInTheDocument();
  });

  it('ignores a slow earlier request that fails after a newer one succeeded', async () => {
    const slow = deferred();
    (global.fetch as any)
      .mockResolvedValueOnce(page([submission('initial', 'draft')]))
      .mockReturnValueOnce(slow.promise)
      .mockResolvedValueOnce(page([submission('newer', 'approved')]));

    render(<SubmissionList />);
    expect(await screen.findByText('initial@example.com')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'draft' }));
    await userEvent.click(screen.getByRole('button', { name: 'approved' }));
    expect(await screen.findByText('newer@example.com')).toBeInTheDocument();

    slow.reject(new Error('Network down'));
    await flush();

    expect(screen.queryByText('Network down')).not.toBeInTheDocument();
    expect(screen.getByText('newer@example.com')).toBeInTheDocument();
  });

  it('shows a previously loaded list immediately, with no skeleton', async () => {
    (global.fetch as any).mockResolvedValueOnce(page([submission('cached', 'submitted')]));
    const first = render(<SubmissionList />);
    expect(await screen.findByText('cached@example.com')).toBeInTheDocument();
    first.unmount();

    (global.fetch as any).mockImplementation(() => new Promise(() => {}));
    render(<SubmissionList />);

    expect(screen.getByText('cached@example.com')).toBeInTheDocument();
    expect(screen.queryByText(/loading submissions/i)).not.toBeInTheDocument();
  });
});
