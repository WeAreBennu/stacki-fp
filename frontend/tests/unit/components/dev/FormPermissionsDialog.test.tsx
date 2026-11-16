import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FormPermissionsDialog } from '@/components/dev/FormPermissionsDialog';
import type { FormPermission } from '@/components/dev/useFormPermissions';
import type { User } from '@/lib/users/types';

const mockUseFormPermissions = vi.hoisted(() => vi.fn());
vi.mock('@/components/dev/useFormPermissions', () => ({
  useFormPermissions: (formId: string) => mockUseFormPermissions(formId),
}));

const mockUseUsers = vi.hoisted(() => vi.fn());
vi.mock('@/components/admin/useUsers', () => ({
  useUsers: () => mockUseUsers(),
}));

const clientUser: User = {
  id: 'user-1',
  email: 'client@example.com',
  role: 'client',
  company_name: 'Acme', first_name: null, last_name: null, job_title: null,
  is_active: true,
  must_change_password: false,
  created_at: 't',
  updated_at: 't',
};

const otherClientUser: User = {
  id: 'user-2',
  email: 'other@example.com',
  role: 'client',
  company_name: 'Beta', first_name: null, last_name: null, job_title: null,
  is_active: true,
  must_change_password: false,
  created_at: 't',
  updated_at: 't',
};

const grant: FormPermission = {
  id: 'p1',
  form_id: 'form-1',
  user_id: 'user-1',
  granted_by: 'admin-1',
  created_at: 't',
};

describe('FormPermissionsDialog', () => {
  const grantFn = vi.fn();
  const revokeFn = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    mockUseFormPermissions.mockReturnValue({
      permissions: [grant],
      loading: false,
      error: null,
      grant: grantFn,
      revoke: revokeFn,
    });
    mockUseUsers.mockReturnValue({
      users: [clientUser, otherClientUser],
      loading: false,
      error: null,
    });
  });

  it('lists currently granted client users', () => {
    render(<FormPermissionsDialog formId="form-1" formName="Intake Form" open onClose={vi.fn()} />);

    expect(screen.getByText('client@example.com')).toBeInTheDocument();
  });

  it('only offers not-yet-granted client users in the picker', async () => {
    const user = userEvent.setup();
    render(<FormPermissionsDialog formId="form-1" formName="Intake Form" open onClose={vi.fn()} />);

    await user.click(screen.getByRole('combobox'));

    expect(screen.getByText('other@example.com')).toBeInTheDocument();
    // Already-granted user shouldn't also appear as a pickable option -
    // it's still on screen in the "granted" list above, so scope to the
    // combobox popup's own items instead of the whole document.
    expect(screen.getAllByText('client@example.com')).toHaveLength(1);
  });

  it('shows the picked client by email, not by id (QA-MAP:assign-access-names)', async () => {
    const user = userEvent.setup();
    render(<FormPermissionsDialog formId="form-1" formName="Intake Form" open onClose={vi.fn()} />);

    const picker = screen.getByRole('combobox', { name: 'Client' });
    await user.click(picker);
    await user.click(screen.getByRole('option', { name: 'other@example.com' }));

    expect(picker).toHaveTextContent('other@example.com');
    expect(picker).not.toHaveTextContent('user-2');
  });

  it('revokes access when Revoke is clicked for a granted user', async () => {
    const user = userEvent.setup();
    render(<FormPermissionsDialog formId="form-1" formName="Intake Form" open onClose={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: /revoke/i }));

    expect(revokeFn).toHaveBeenCalledWith('user-1');
  });

  it('shows an empty state when no one has been granted access', () => {
    mockUseFormPermissions.mockReturnValue({
      permissions: [],
      loading: false,
      error: null,
      grant: grantFn,
      revoke: revokeFn,
    });

    render(<FormPermissionsDialog formId="form-1" formName="Intake Form" open onClose={vi.fn()} />);

    expect(screen.getByText(/no clients have access yet/i)).toBeInTheDocument();
  });
});
