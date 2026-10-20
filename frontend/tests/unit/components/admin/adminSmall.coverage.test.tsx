import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AdminDashboard } from '@/components/admin/AdminDashboard';
import { SubmissionVersionHistory } from '@/components/admin/SubmissionVersionHistory';
import { UserTable } from '@/components/admin/UserTable';
import { CreateUserDialog } from '@/components/admin/CreateUserDialog';

const authFetchMock = vi.fn();
vi.mock('@/lib/db/authFetch', () => ({
  authFetch: (...args: unknown[]) => authFetchMock(...args),
}));

vi.mock('@/components/admin/AdminNav', () => ({
  AdminNav: () => <nav aria-label="admin nav" />,
}));

const fetchMock = vi.fn();

describe('AdminDashboard (coverage)', () => {
  beforeEach(() => {
    authFetchMock.mockReset();
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('shows counts and a healthy badge', async () => {
    authFetchMock.mockResolvedValue({
      ok: true,
      json: async () => [{ is_active: true }, { is_active: false }, { is_active: true }],
    });
    fetchMock.mockResolvedValue({ json: async () => ({ status: 'healthy' }) });

    render(<AdminDashboard />);
    expect(await screen.findByText('System: healthy')).toBeInTheDocument();
    expect(screen.getByText('All registered users').previousElementSibling).toHaveTextContent('3');
    expect(screen.getByText('Currently active accounts').previousElementSibling).toHaveTextContent('2');
    expect(screen.getByText('All form submissions').previousElementSibling).toHaveTextContent('0');
  });

  it('defaults to healthy when the health payload has no status', async () => {
    authFetchMock.mockResolvedValue({ ok: true, json: async () => [] });
    fetchMock.mockResolvedValue({ json: async () => ({}) });

    render(<AdminDashboard />);
    expect(await screen.findByText('System: healthy')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith('/api/health');
  });

  it('uses the neutral style for an unknown health status', async () => {
    authFetchMock.mockResolvedValue({ ok: true, json: async () => [] });
    fetchMock.mockResolvedValue({ json: async () => ({ status: 'maintenance' }) });

    render(<AdminDashboard />);
    const badge = (await screen.findByText('System: maintenance')).parentElement as HTMLElement;
    expect(badge.className).toContain('bg-gray-100');
  });

  it('shows the degraded and unhealthy styles', async () => {
    authFetchMock.mockResolvedValue({ ok: true, json: async () => [] });
    fetchMock.mockResolvedValue({ json: async () => ({ status: 'degraded' }) });
    const { unmount } = render(<AdminDashboard />);
    expect((await screen.findByText('System: degraded')).parentElement?.className).toContain('bg-yellow-100');
    unmount();

    fetchMock.mockResolvedValue({ json: async () => ({ status: 'unhealthy' }) });
    render(<AdminDashboard />);
    expect((await screen.findByText('System: unhealthy')).parentElement?.className).toContain('bg-red-100');
  });

  it('shows the users error message when the users request fails', async () => {
    authFetchMock.mockResolvedValue({ ok: false, json: async () => ({}) });
    render(<AdminDashboard />);
    expect(await screen.findByText('Failed to fetch users')).toBeInTheDocument();
  });

  it('shows a generic message when a non-Error is thrown', async () => {
    authFetchMock.mockRejectedValue('bad');
    render(<AdminDashboard />);
    expect(await screen.findByText('Failed to load dashboard')).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByText(/loading dashboard/i)).toBeNull());
  });
});

describe('SubmissionVersionHistory (coverage)', () => {
  beforeEach(() => {
    authFetchMock.mockReset();
  });

  it('loads history on first expand and lists each edit', async () => {
    const user = userEvent.setup();
    authFetchMock.mockResolvedValue({
      ok: true,
      json: async () => [{ id: 'v1', created_at: '2026-09-15T10:00:00Z', edit_reason: 'Typo fix' }],
    });
    render(<SubmissionVersionHistory submissionId="sub-1" />);
    await user.click(screen.getByRole('button', { name: 'Show version history' }));
    expect(await screen.findByText('Typo fix')).toBeInTheDocument();
    expect(authFetchMock).toHaveBeenCalledWith('/api/submissions/sub-1/versions');

    await user.click(screen.getByRole('button', { name: 'Hide version history' }));
    await user.click(screen.getByRole('button', { name: 'Show version history' }));
    expect(authFetchMock).toHaveBeenCalledTimes(1);
  });

  it('says so when there are no edits', async () => {
    const user = userEvent.setup();
    authFetchMock.mockResolvedValue({ ok: true, json: async () => [] });
    render(<SubmissionVersionHistory submissionId="sub-2" />);
    await user.click(screen.getByRole('button', { name: 'Show version history' }));
    expect(await screen.findByText('No edits to form data yet.')).toBeInTheDocument();
  });

  it('shows the loading text while the request is pending', async () => {
    const user = userEvent.setup();
    authFetchMock.mockReturnValue(new Promise(() => {}));
    render(<SubmissionVersionHistory submissionId="sub-3" />);
    await user.click(screen.getByRole('button', { name: 'Show version history' }));
    expect(screen.getByText('Loading...')).toBeInTheDocument();
  });

  it('shows the server error when the request is rejected', async () => {
    const user = userEvent.setup();
    authFetchMock.mockResolvedValue({ ok: false, json: async () => ({}) });
    render(<SubmissionVersionHistory submissionId="sub-4" />);
    await user.click(screen.getByRole('button', { name: 'Show version history' }));
    expect(await screen.findByText('Failed to load version history')).toBeInTheDocument();
  });

  it('shows a generic error when a non-Error is thrown', async () => {
    const user = userEvent.setup();
    authFetchMock.mockRejectedValue('x');
    render(<SubmissionVersionHistory submissionId="sub-5" />);
    await user.click(screen.getByRole('button', { name: 'Show version history' }));
    expect(await screen.findByText('Failed to load version history')).toBeInTheDocument();
  });
});

describe('UserTable role colours (coverage)', () => {
  it('uses the neutral badge for an unrecognised role', () => {
    render(
      <UserTable
        users={[{ id: 'x', email: 'odd@example.com', role: 'guest', company_name: null, is_active: true, us_person_verified: false } as never]}
        onDelete={vi.fn()}
        onDeactivate={vi.fn()}
      />
    );
    expect(screen.getByText('guest').className).toContain('bg-gray-100');
    expect(screen.getByText('-')).toBeInTheDocument();
  });
});

describe('CreateUserDialog dismissal (coverage)', () => {
  it('closes when the dialog is dismissed with Escape', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<CreateUserDialog open onClose={onClose} onSuccess={vi.fn()} />);
    expect(screen.getByText('Create New User')).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
