import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SubmissionVersionHistory } from '@/components/admin/SubmissionVersionHistory';
import { UserTable } from '@/components/admin/UserTable';
import { CreateUserDialog } from '@/components/admin/CreateUserDialog';

const authFetchMock = vi.fn();
vi.mock('@/lib/db/authFetch', () => ({
  authFetch: (...args: unknown[]) => authFetchMock(...args),
}));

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
  it('leaves an unrecognised role uncoloured', () => {
    render(
      <UserTable
        users={[{ id: 'x', email: 'odd@example.com', role: 'guest', company_id: null, company: null, is_active: true } as never]}
        onDelete={vi.fn()}
        onDeactivate={vi.fn()}
        onRoleChange={vi.fn()}
      />
    );
    expect(screen.getByText('guest').className).not.toMatch(/text-(primary|foreground|muted-foreground)/);
    expect(screen.getByText('-')).toBeInTheDocument();
  });
});

describe('CreateUserDialog dismissal (coverage)', () => {
  it('closes when the dialog is dismissed with Escape', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<CreateUserDialog open onClose={onClose} onSuccess={vi.fn()} mode="email_link" />);
    expect(screen.getByRole('dialog', { name: 'Create user' })).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
