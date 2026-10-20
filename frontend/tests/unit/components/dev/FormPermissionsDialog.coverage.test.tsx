import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FormPermissionsDialog } from '@/components/dev/FormPermissionsDialog';

const mockUseFormPermissions = vi.hoisted(() => vi.fn());
vi.mock('@/components/dev/useFormPermissions', () => ({
  useFormPermissions: (formId: string) => mockUseFormPermissions(formId),
}));

const mockUseUsers = vi.hoisted(() => vi.fn());
vi.mock('@/components/admin/useUsers', () => ({
  useUsers: () => mockUseUsers(),
}));

const granted = { id: 'u1', email: 'granted@example.com', role: 'client' };
const free = { id: 'u2', email: 'free@example.com', role: 'client' };
const staff = { id: 'u3', email: 'staff@example.com', role: 'admin' };

function hook(overrides: Record<string, unknown> = {}) {
  return {
    permissions: [{ id: 'p1', form_id: 'f1', user_id: 'u1', granted_by: null, created_at: 'x' }],
    loading: false,
    error: null,
    grant: vi.fn().mockResolvedValue(undefined),
    revoke: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  };
}

describe('FormPermissionsDialog (coverage)', () => {
  beforeEach(() => {
    mockUseUsers.mockReturnValue({ users: [granted, free, staff] });
  });

  it('shows the form name, loading state and the granted clients only', () => {
    mockUseFormPermissions.mockReturnValue(hook({ loading: true, permissions: [] }));
    const { rerender } = render(
      <FormPermissionsDialog formId="f1" formName="Intake" open onClose={() => {}} />
    );
    expect(screen.getByText('Manage Access: Intake')).toBeInTheDocument();
    expect(screen.getByText('Loading...')).toBeInTheDocument();

    mockUseFormPermissions.mockReturnValue(hook());
    rerender(<FormPermissionsDialog formId="f1" formName="Intake" open onClose={() => {}} />);
    expect(screen.getByText('granted@example.com')).toBeInTheDocument();
    expect(screen.queryByText('staff@example.com')).toBeNull();
    expect(mockUseFormPermissions).toHaveBeenCalledWith('f1');
  });

  it('says so when no client has access yet', () => {
    mockUseFormPermissions.mockReturnValue(hook({ permissions: [] }));
    render(<FormPermissionsDialog formId="f1" formName="Intake" open onClose={() => {}} />);
    expect(screen.getByText('No clients have access yet.')).toBeInTheDocument();
  });

  it('revokes a grant', async () => {
    const user = userEvent.setup();
    const h = hook();
    mockUseFormPermissions.mockReturnValue(h);
    render(<FormPermissionsDialog formId="f1" formName="Intake" open onClose={() => {}} />);
    await user.click(screen.getByRole('button', { name: 'Revoke' }));
    expect(h.revoke).toHaveBeenCalledWith('u1');
  });

  it('shows the error message when revoke fails with an Error', async () => {
    const user = userEvent.setup();
    mockUseFormPermissions.mockReturnValue(hook({ revoke: vi.fn().mockRejectedValue(new Error('Locked by policy')) }));
    render(<FormPermissionsDialog formId="f1" formName="Intake" open onClose={() => {}} />);
    await user.click(screen.getByRole('button', { name: 'Revoke' }));
    expect(await screen.findByText('Locked by policy')).toBeInTheDocument();
  });

  it('falls back to a generic message when revoke throws a non-Error', async () => {
    const user = userEvent.setup();
    mockUseFormPermissions.mockReturnValue(hook({ revoke: vi.fn().mockRejectedValue('nope') }));
    render(<FormPermissionsDialog formId="f1" formName="Intake" open onClose={() => {}} />);
    await user.click(screen.getByRole('button', { name: 'Revoke' }));
    expect(await screen.findByText('Failed to revoke access')).toBeInTheDocument();
  });

  it('shows the hook error (fetch failure) in the alert', () => {
    mockUseFormPermissions.mockReturnValue(hook({ error: 'Failed to fetch permissions' }));
    render(<FormPermissionsDialog formId="f1" formName="Intake" open onClose={() => {}} />);
    expect(screen.getByText('Failed to fetch permissions')).toBeInTheDocument();
  });

  it('grants access to the chosen client and clears the selection', async () => {
    const user = userEvent.setup();
    const h = hook();
    mockUseFormPermissions.mockReturnValue(h);
    render(<FormPermissionsDialog formId="f1" formName="Intake" open onClose={() => {}} />);

    const grant = screen.getByRole('button', { name: 'Grant' });
    expect(grant).toBeDisabled();

    await user.click(screen.getByRole('combobox', { name: 'Client' }));
    await user.click(await screen.findByRole('option', { name: 'free@example.com' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Grant' })).toBeEnabled());
    await user.click(screen.getByRole('button', { name: 'Grant' }));

    expect(h.grant).toHaveBeenCalledWith('u2');
    await waitFor(() => expect(screen.getByRole('button', { name: 'Grant' })).toBeDisabled());
  });

  it('shows the error when grant fails, and keeps the selection', async () => {
    const user = userEvent.setup();
    mockUseFormPermissions.mockReturnValue(hook({ grant: vi.fn().mockRejectedValue(new Error('Quota reached')) }));
    render(<FormPermissionsDialog formId="f1" formName="Intake" open onClose={() => {}} />);

    await user.click(screen.getByRole('combobox', { name: 'Client' }));
    await user.click(await screen.findByRole('option', { name: 'free@example.com' }));
    await user.click(screen.getByRole('button', { name: 'Grant' }));

    expect(await screen.findByText('Quota reached')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Grant' })).toBeEnabled();
  });

  it('falls back to a generic grant message when a non-Error is thrown', async () => {
    const user = userEvent.setup();
    mockUseFormPermissions.mockReturnValue(hook({ grant: vi.fn().mockRejectedValue({ code: 1 }) }));
    render(<FormPermissionsDialog formId="f1" formName="Intake" open onClose={() => {}} />);

    await user.click(screen.getByRole('combobox', { name: 'Client' }));
    await user.click(await screen.findByRole('option', { name: 'free@example.com' }));
    await user.click(screen.getByRole('button', { name: 'Grant' }));

    expect(await screen.findByText('Failed to grant access')).toBeInTheDocument();
  });

  it('closes through Done and through the dialog dismiss', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    mockUseFormPermissions.mockReturnValue(hook());
    render(<FormPermissionsDialog formId="f1" formName="Intake" open onClose={onClose} />);
    await user.click(screen.getByRole('button', { name: 'Done' }));
    expect(onClose).toHaveBeenCalledTimes(1);
    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});
