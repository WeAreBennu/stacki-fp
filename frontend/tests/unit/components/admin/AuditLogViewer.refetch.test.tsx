// Refetch behavior when filters change: the page must not unmount into the
// full-page loading state, and a slow earlier response must not overwrite
// a newer one.

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AuditLogViewer } from '@/components/admin/AuditLogViewer';

const log = (id: string, resource_type: string) => ({
  id,
  user_id: 'user-1',
  user_email: `${id}@example.com`,
  user_role: 'admin',
  action: 'UPDATE',
  resource_type,
  resource_id: `resource-${id}`,
  old_data: null,
  new_data: null,
  created_at: '2024-01-01T12:00:00Z',
});

const page = (logs: unknown[]) => ({
  ok: true,
  json: async () => ({ logs, total: logs.length, page: 1, limit: 50, totalPages: 1 }),
});

function deferred() {
  let resolve!: (value: unknown) => void;
  const promise = new Promise(r => { resolve = r; });
  return { promise, resolve };
}

describe('AuditLogViewer refetching', () => {
  beforeEach(() => {
    global.fetch = vi.fn();
  });

  it('keeps the filters on screen while refetching after an empty result', async () => {
    const pending = deferred();
    (global.fetch as any)
      .mockResolvedValueOnce(page([]))
      .mockReturnValueOnce(pending.promise);

    render(<AuditLogViewer />);
    expect(await screen.findByText('No audit logs found')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'form' }));

    expect(screen.queryByText('Loading audit logs...')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'form' })).toBeInTheDocument();

    pending.resolve(page([log('a', 'form')]));
    expect(await screen.findByText('a@example.com')).toBeInTheDocument();
  });

  it('ignores a slow earlier response that arrives after a newer one', async () => {
    const slow = deferred();
    (global.fetch as any)
      .mockResolvedValueOnce(page([log('initial', 'user')]))
      .mockReturnValueOnce(slow.promise)
      .mockResolvedValueOnce(page([log('newer', 'form')]));

    render(<AuditLogViewer />);
    expect(await screen.findByText('initial@example.com')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'user' }));
    await userEvent.click(screen.getByRole('button', { name: 'form' }));
    expect(await screen.findByText('newer@example.com')).toBeInTheDocument();

    slow.resolve(page([log('stale', 'user')]));
    await waitFor(() => expect(global.fetch).toHaveBeenCalledTimes(3));
    await new Promise(r => setTimeout(r, 0));

    expect(screen.queryByText('stale@example.com')).not.toBeInTheDocument();
    expect(screen.getByText('newer@example.com')).toBeInTheDocument();
  });

  it('ignores a slow earlier request that fails after a newer one succeeded', async () => {
    let rejectSlow!: (reason: unknown) => void;
    const slow = new Promise((_, reject) => { rejectSlow = reject; });
    (global.fetch as any)
      .mockResolvedValueOnce(page([log('initial', 'user')]))
      .mockReturnValueOnce(slow)
      .mockResolvedValueOnce(page([log('newer', 'form')]));

    render(<AuditLogViewer />);
    expect(await screen.findByText('initial@example.com')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'user' }));
    await userEvent.click(screen.getByRole('button', { name: 'form' }));
    expect(await screen.findByText('newer@example.com')).toBeInTheDocument();

    rejectSlow(new Error('Network down'));
    await new Promise(r => setTimeout(r, 0));

    expect(screen.queryByText('Network down')).not.toBeInTheDocument();
    expect(screen.getByText('newer@example.com')).toBeInTheDocument();
  });
});
