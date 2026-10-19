// A failed list fetch shows an inline error above the results, keeps the
// filters usable, is cleared by the next successful fetch, and can be
// retried without reloading (#104).

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AuditLogViewer } from '@/components/admin/AuditLogViewer';

const log = (id: string) => ({
  id,
  user_id: 'user-1',
  user_email: `${id}@example.com`,
  user_role: 'admin',
  action: 'UPDATE',
  resource_type: 'form',
  resource_id: `resource-${id}`,
  old_data: null,
  new_data: null,
  created_at: '2024-01-01T12:00:00Z',
});

const page = (logs: unknown[]) => ({
  ok: true,
  json: async () => ({ logs, total: logs.length, page: 1, limit: 50, totalPages: 1 }),
});

const failed = { ok: false, json: async () => ({}) };

describe('AuditLogViewer fetch errors', () => {
  beforeEach(() => {
    global.fetch = vi.fn();
  });

  it('keeps the filters on screen when a refetch fails', async () => {
    (global.fetch as any).mockResolvedValueOnce(page([log('a')])).mockResolvedValueOnce(failed);

    render(<AuditLogViewer />);
    expect(await screen.findByText('a@example.com')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'form' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Failed to fetch audit logs');
    expect(screen.getByRole('button', { name: 'Export CSV' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'form' })).toBeInTheDocument();
  });

  it('clears the error on the next successful fetch', async () => {
    (global.fetch as any)
      .mockResolvedValueOnce(page([]))
      .mockResolvedValueOnce(failed)
      .mockResolvedValueOnce(page([log('b')]));

    render(<AuditLogViewer />);
    expect(await screen.findByText('No audit logs found')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'form' }));
    expect(await screen.findByRole('alert')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'user' }));
    expect(await screen.findByText('b@example.com')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('retries the same request from the Retry button', async () => {
    (global.fetch as any).mockResolvedValueOnce(failed).mockResolvedValueOnce(page([log('c')]));

    render(<AuditLogViewer />);
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));

    expect(await screen.findByText('c@example.com')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(global.fetch).toHaveBeenCalledTimes(2);
  });
});
