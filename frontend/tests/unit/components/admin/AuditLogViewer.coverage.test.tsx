import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AuditLogViewer } from '@/components/admin/AuditLogViewer';

const authFetchMock = vi.fn();
vi.mock('@/lib/db/authFetch', () => ({
  authFetch: (...args: unknown[]) => authFetchMock(...args),
}));

const log = (overrides: Record<string, unknown> = {}) => ({
  id: 'log-1',
  user_id: 'u1',
  user_email: 'pat@example.com',
  user_role: 'admin',
  action: 'INSERT',
  resource_type: 'user',
  resource_id: '12345678-aaaa-bbbb-cccc-000000000000',
  old_data: null,
  new_data: { name: 'Pat' },
  created_at: '2026-09-15T10:00:00Z',
  ...overrides,
});

const page = (logs: unknown[], extra: Record<string, unknown> = {}) => ({
  ok: true,
  json: async () => ({ logs, total: logs.length, page: 1, limit: 50, totalPages: 1, ...extra }),
});

describe('AuditLogViewer (coverage)', () => {
  beforeEach(() => {
    authFetchMock.mockReset();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('sends the end date as an ISO timestamp when set', async () => {
    authFetchMock.mockResolvedValue(page([log()]));
    render(<AuditLogViewer />);
    await screen.findByText('1 total entry');

    fireEvent.click(document.getElementById('date-to') as HTMLButtonElement);
    const day = (await screen.findByRole('gridcell', { name: '15' })).querySelector('button') as HTMLButtonElement;
    fireEvent.click(day);

    const today = new Date();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const picked = `${today.getFullYear()}-${month}-15`;
    await waitFor(() =>
      expect(authFetchMock).toHaveBeenLastCalledWith(
        expect.stringContaining(`date_to=${encodeURIComponent(new Date(picked).toISOString())}`)
      )
    );
  });

  it('adds and then removes an action filter', async () => {
    const user = userEvent.setup();
    authFetchMock.mockResolvedValue(page([log()]));
    render(<AuditLogViewer />);
    await screen.findByText('1 total entry');

    await user.click(screen.getByRole('button', { name: 'INSERT' }));
    await waitFor(() => expect(authFetchMock).toHaveBeenLastCalledWith(expect.stringContaining('action=INSERT')));
    expect(screen.getByRole('button', { name: 'INSERT' })).toHaveAttribute('aria-pressed', 'true');

    await user.click(screen.getByRole('button', { name: 'INSERT' }));
    await waitFor(() => expect(authFetchMock.mock.calls[authFetchMock.mock.calls.length - 1][0]).not.toContain('action='));
    expect(screen.getByRole('button', { name: 'INSERT' })).toHaveAttribute('aria-pressed', 'false');
  });

  it('adds and then removes a resource filter', async () => {
    const user = userEvent.setup();
    authFetchMock.mockResolvedValue(page([log()]));
    render(<AuditLogViewer />);
    await screen.findByText('1 total entry');

    await user.click(screen.getByRole('button', { name: 'submission' }));
    await waitFor(() => expect(authFetchMock).toHaveBeenLastCalledWith(expect.stringContaining('resource_type=submission')));
    expect(screen.getByRole('button', { name: 'submission' })).toHaveAttribute('aria-pressed', 'true');

    await user.click(screen.getByRole('button', { name: 'submission' }));
    await waitFor(() => expect(authFetchMock.mock.calls[authFetchMock.mock.calls.length - 1][0]).not.toContain('resource_type='));
  });

  it('shows a generic load error when a non-Error is thrown', async () => {
    authFetchMock.mockRejectedValue('bad');
    render(<AuditLogViewer />);
    expect(await screen.findByText('Failed to load audit logs')).toBeInTheDocument();
  });

  it('colours each known action and falls back for an unknown one', async () => {
    authFetchMock.mockResolvedValue(
      page([
        log({ id: 'a', action: 'UPDATE' }),
        log({ id: 'b', action: 'DELETE' }),
        log({ id: 'c', action: 'MYSTERY', user_email: null, user_role: null, resource_id: null }),
        log({ id: 'd', action: 'VIEW' }),
      ], { total: 4 })
    );
    render(<AuditLogViewer />);
    expect(await screen.findByText('4 total entries')).toBeInTheDocument();
    expect(screen.getByText('UPDATE', { selector: 'span' }).className).toContain('text-info');
    expect(screen.getByText('DELETE', { selector: 'span' }).className).toContain('text-destructive');
    expect(screen.getByText('MYSTERY', { selector: 'span' }).className).toContain('text-muted-foreground');
    expect(screen.getByText('VIEW', { selector: 'span' }).className).toContain('text-muted-foreground');
    expect(screen.getByRole('button', { name: 'VIEW' })).toBeInTheDocument();
    expect(screen.getByText('System')).toBeInTheDocument();
  });

  it('exports the visible rows as CSV, substituting System and blanks', async () => {
    const user = userEvent.setup();
    authFetchMock.mockResolvedValue(
      page([
        log({ id: 'a', user_email: null, resource_id: null }),
        log({ id: 'b', user_email: 'b@example.com', resource_id: 'r-2' }),
      ], { total: 2 })
    );
    const createObjectURL = vi.fn(() => 'blob:audit');
    const revokeObjectURL = vi.fn();
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL, revokeObjectURL }));
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      expect(this.getAttribute('download')).toMatch(/^audit-log-\d{4}-\d{2}-\d{2}\.csv$/);
    });

    render(<AuditLogViewer />);
    await screen.findByText('2 total entries');
    await user.click(screen.getByRole('button', { name: 'Export CSV' }));

    const blob = (createObjectURL.mock.calls[0] as unknown[])[0] as Blob;
    const text = await blob.text();
    const [header, first, second] = text.split('\n');
    expect(header).toBe('ID,User,Action,Resource Type,Resource ID,Created At');
    expect(first).toContain('"System"');
    expect(first).toContain('""');
    expect(second).toContain('"b@example.com"');
    expect(second).toContain('"r-2"');
    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:audit');
  });

  it('pages with Next and Previous', async () => {
    const user = userEvent.setup();
    authFetchMock.mockResolvedValueOnce(page([log()], { totalPages: 2, total: 60 }));
    render(<AuditLogViewer />);
    await screen.findByText('60 total entries');
    expect(screen.getByRole('button', { name: 'Previous page' })).toBeDisabled();

    authFetchMock.mockResolvedValue(page([log({ id: 'p2' })], { totalPages: 2, total: 60 }));
    await user.click(screen.getByRole('button', { name: 'Next page' }));
    await waitFor(() => expect(screen.getByText('Page 2 of 2')).toBeInTheDocument());
    expect(screen.getByRole('button', { name: 'Next page' })).toBeDisabled();

    await user.click(screen.getByRole('button', { name: 'Previous page' }));
    await waitFor(() => expect(screen.getByText('Page 1 of 2')).toBeInTheDocument());
  });

  it('details dialog shows the actor, resource id, object diffs and null values', async () => {
    const user = userEvent.setup();
    authFetchMock.mockResolvedValue(
      page([
        log({
          id: 'd1',
          action: 'UPDATE',
          user_email: null,
          user_role: null,
          resource_id: 'abcdef12-0000',
          old_data: { tags: ['a'], note: 'old', gone: 1 },
          new_data: { tags: ['b'], note: 'new', gone: null },
        }),
      ])
    );
    render(<AuditLogViewer />);
    await screen.findByText('1 total entry');

    await user.click(screen.getByRole('button', { name: 'View details' }));
    const dialog = await screen.findByRole('dialog', { name: 'Audit log details' });
    expect(dialog).toHaveTextContent('abcdef12-0000');
    expect(dialog).toHaveTextContent('System');
    expect(dialog.querySelector('pre')).not.toBeNull();
    expect(screen.getAllByText('null').length).toBeGreaterThan(0);
    expect(screen.getByText('new')).toBeInTheDocument();
    expect(screen.getByText('old')).toBeInTheDocument();
  });

  it('details dialog says so when nothing changed, and closes on Escape', async () => {
    const user = userEvent.setup();
    authFetchMock.mockResolvedValue(
      page([log({ id: 'd2', action: 'UPDATE', old_data: { a: 1 }, new_data: { a: 1 }, user_email: 'x@example.com', user_role: 'client' })])
    );
    render(<AuditLogViewer />);
    await screen.findByText('1 total entry');

    await user.click(screen.getByRole('button', { name: 'View details' }));
    expect(await screen.findByText('No changes to display')).toBeInTheDocument();
    expect(screen.getAllByText('client').length).toBeGreaterThan(0);

    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Audit log details' })).toBeNull());
  });
});
