// Admin user management in `password` mode (the MVP default): clients get a
// temporary password, and admins can reset anyone's password.

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CreateUserFields } from '@/components/admin/CreateUserFields';
import { ResetPasswordDialog } from '@/components/admin/ResetPasswordDialog';
import { UserManagement } from '@/components/admin/UserManagement';
import type { User } from '@/lib/users/types';

vi.mock('@/components/admin/useCompanyOptions', () => ({
  useCompanyOptions: () => ({ options: [{ id: '3f1f8e8e-1a2b-4c3d-9e8f-0a1b2c3d4e5f', name: 'Acme Corp', is_active: true }] }),
}));

global.fetch = vi.fn();

const user = (overrides: Partial<User>): User => ({
  id: '1',
  email: 'x@example.com',
  role: 'client',
  company_id: null,
  first_name: null,
  last_name: null,
  job_title: null,
  is_active: true,
  must_change_password: false,
  created_at: '2026-11-16T00:00:00Z',
  updated_at: '2026-11-16T00:00:00Z',
  ...overrides,
});

const people = [
  user({ id: '1', email: 'admin@qp.local', role: 'admin' }),
  user({ id: '2', email: 'client@acme.example.com', role: 'client' }),
  user({ id: '3', email: 'dev@qp.local', role: 'developer' }),
];

const routeFetch = (overrides: (url: string, options?: any) => any = () => undefined) =>
  (global.fetch as any).mockImplementation((url: string, options?: any) =>
    Promise.resolve(overrides(url, options) ?? { ok: true, json: async () => people }));

describe('CreateUserFields in password mode', () => {
  it('asks for a temporary password for a client, shared by the admin', () => {
    render(
      <CreateUserFields formData={{ email: '', role: 'client', company_id: '' }} onChange={vi.fn()} loading={false} mode="password" />
    );
    expect(screen.getByLabelText('Password')).toBeRequired();
    expect(screen.getByLabelText('Password')).toHaveAccessibleDescription(/No email is sent/);
    expect(screen.queryByText(/invite link/)).not.toBeInTheDocument();
  });

  it('keeps the typed password when switching between client and staff', async () => {
    const onChange = vi.fn();
    render(
      <CreateUserFields
        formData={{ email: '', role: 'admin', company_id: '', password: 'Secret123!abc' }}
        onChange={onChange}
        loading={false}
        mode="password"
      />
    );
    await userEvent.selectOptions(screen.getByLabelText('Role'), 'client');
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ role: 'client', password: 'Secret123!abc' }));
  });
});

describe('ResetPasswordDialog', () => {
  it('submits the typed temporary password', async () => {
    const onConfirm = vi.fn();
    render(<ResetPasswordDialog user={people[1]} saving={false} onCancel={vi.fn()} onConfirm={onConfirm} />);

    expect(screen.getByRole('dialog', { name: 'Reset password' })).toHaveTextContent('client@acme.example.com');
    await userEvent.type(screen.getByLabelText('Temporary password'), 'Temp-Pass-123!');
    await userEvent.click(screen.getByRole('button', { name: 'Set temporary password' }));

    expect(onConfirm).toHaveBeenCalledWith('Temp-Pass-123!');
  });

  it('cancels, and cannot be dismissed while saving', async () => {
    const onCancel = vi.fn();
    const { rerender } = render(<ResetPasswordDialog user={people[1]} saving={false} onCancel={onCancel} onConfirm={vi.fn()} />);
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onCancel).toHaveBeenCalledTimes(1);

    rerender(<ResetPasswordDialog user={people[1]} saving onCancel={onCancel} onConfirm={vi.fn()} />);
    expect(screen.getByRole('button', { name: 'Saving...' })).toBeDisabled();
    await userEvent.keyboard('{Escape}');
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('closes on Escape when idle', async () => {
    const onCancel = vi.fn();
    render(<ResetPasswordDialog user={people[1]} saving={false} onCancel={onCancel} onConfirm={vi.fn()} />);
    await userEvent.keyboard('{Escape}');
    expect(onCancel).toHaveBeenCalled();
  });
});

describe('UserManagement in password mode', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    routeFetch();
  });

  it('announces a new client without mentioning an invite', async () => {
    routeFetch((url, options) =>
      url === '/api/users' && options?.method === 'POST' ? { ok: true, json: async () => ({ id: '9' }) } : undefined);
    render(<UserManagement currentUserId="1" mode="password" canResetPasswords />);
    await userEvent.click(await screen.findByRole('button', { name: 'Create user' }));
    await userEvent.type(screen.getByLabelText('Email'), 'new@acme.example.com');
    await userEvent.selectOptions(screen.getByLabelText(/^Company/), 'Acme Corp');
    await userEvent.type(screen.getByLabelText('Password'), 'Str0ng!Password#');
    await userEvent.click(screen.getByRole('button', { name: 'Create user' }));

    expect(await screen.findByRole('status')).toHaveTextContent(/^Created new@acme\.example\.com$/);
  });

  it('offers Reset password on every other row to an admin', async () => {
    render(<UserManagement currentUserId="1" mode="password" canResetPasswords />);
    expect(await screen.findByRole('button', { name: 'Reset password for client@acme.example.com' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reset password for dev@qp.local' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Reset password for admin@qp.local' })).not.toBeInTheDocument();
  });

  it('hides Reset password from non-admins', async () => {
    render(<UserManagement currentUserId="1" mode="password" />);
    await screen.findByText('client@acme.example.com');
    expect(screen.queryByRole('button', { name: /Reset password/ })).not.toBeInTheDocument();
  });

  it('hides Reset password for clients in email_link mode, but not for staff', async () => {
    render(<UserManagement currentUserId="1" mode="email_link" canResetPasswords />);
    await screen.findByText('client@acme.example.com');
    expect(screen.queryByRole('button', { name: 'Reset password for client@acme.example.com' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reset password for dev@qp.local' })).toBeInTheDocument();
  });

  it('resets a password through the API and announces it', async () => {
    routeFetch((url) => (url.endsWith('/password') ? { ok: true, json: async () => ({ ok: true }) } : undefined));
    render(<UserManagement currentUserId="1" mode="password" canResetPasswords />);
    await userEvent.click(await screen.findByRole('button', { name: 'Reset password for client@acme.example.com' }));
    await userEvent.type(screen.getByLabelText('Temporary password'), 'Temp-Pass-123!');
    await userEvent.click(screen.getByRole('button', { name: 'Set temporary password' }));

    expect(await screen.findByRole('status')).toHaveTextContent('Set a temporary password for client@acme.example.com');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    const call = (global.fetch as any).mock.calls.find(([url]: [string]) => url === '/api/users/2/password');
    expect(call[1].method).toBe('POST');
    expect(JSON.parse(call[1].body)).toEqual({ password: 'Temp-Pass-123!' });
  });

  it('keeps the dialog open with the error when the reset fails', async () => {
    routeFetch((url) => (url.endsWith('/password') ? { ok: false, json: async () => ({ error: 'Password must be at least 12 characters' }) } : undefined));
    render(<UserManagement currentUserId="1" mode="password" canResetPasswords />);
    await userEvent.click(await screen.findByRole('button', { name: 'Reset password for client@acme.example.com' }));
    await userEvent.type(screen.getByLabelText('Temporary password'), 'short');
    await userEvent.click(screen.getByRole('button', { name: 'Set temporary password' }));

    const dialog = screen.getByRole('dialog', { name: 'Reset password' });
    await waitFor(() => expect(within(dialog).getByRole('alert')).toHaveTextContent('Password must be at least 12 characters'));
    expect(screen.getByRole('dialog', { name: 'Reset password' })).toBeInTheDocument();
  });

  it('closes the reset dialog on Cancel', async () => {
    render(<UserManagement currentUserId="1" mode="password" canResetPasswords />);
    await userEvent.click(await screen.findByRole('button', { name: 'Reset password for client@acme.example.com' }));
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
