import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const { authFetch } = vi.hoisted(() => ({ authFetch: vi.fn() }));
vi.mock('@/lib/db/authFetch', () => ({ authFetch }));

import { ChangePasswordForm } from '@/components/account/ChangePasswordForm';

const reply = (body: unknown, ok = true) => ({ ok, json: async () => body });
const CURRENT = 'Old-Pass-Word1';
const NEW = 'Brand-New-Pass1';

const field = (name: RegExp) => screen.getByLabelText(name);
const current = () => field(/^current password/i);
const fresh = () => field(/^new password/i);
const confirm = () => field(/^confirm new password/i);

async function fill(values: { current?: string; next?: string; confirm?: string }) {
  render(<ChangePasswordForm />);
  if (values.current) await userEvent.type(current(), values.current);
  if (values.next) await userEvent.type(fresh(), values.next);
  if (values.confirm) await userEvent.type(confirm(), values.confirm);
  await userEvent.click(screen.getByRole('button', { name: 'Change password' }));
}

describe('ChangePasswordForm', () => {
  beforeEach(() => vi.clearAllMocks());

  it('labels three password inputs with the right autocomplete hints', () => {
    render(<ChangePasswordForm />);
    expect(current()).toHaveAttribute('type', 'password');
    expect(current()).toHaveAttribute('autocomplete', 'current-password');
    expect(fresh()).toHaveAttribute('autocomplete', 'new-password');
    expect(confirm()).toHaveAttribute('autocomplete', 'new-password');
  });

  it('sends the change, clears the fields and announces it', async () => {
    authFetch.mockResolvedValue(reply({ ok: true }));
    await fill({ current: CURRENT, next: NEW, confirm: NEW });
    expect(authFetch).toHaveBeenCalledWith('/api/profile/password', expect.objectContaining({
      method: 'PUT',
      body: JSON.stringify({ current_password: CURRENT, new_password: NEW, confirm_password: NEW }),
    }));
    expect(await screen.findByRole('status')).toHaveTextContent('Your password is changed. Your other devices are signed out.');
    expect(current()).toHaveValue('');
    expect(fresh()).toHaveValue('');
    expect(confirm()).toHaveValue('');
  });

  it('marks invalid fields, with their errors announced, without calling the server', async () => {
    await fill({ next: 'short' });
    expect(current()).toHaveAttribute('aria-invalid', 'true');
    expect(current()).toHaveAttribute('aria-describedby', 'current_password-error');
    expect(fresh()).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByText('Enter your current password')).toHaveAttribute('role', 'alert');
    expect(screen.getByText('Password must be at least 12 characters')).toBeInTheDocument();
    expect(authFetch).not.toHaveBeenCalled();
  });

  it('shows the field error the server gave, e.g. a wrong current password', async () => {
    authFetch.mockResolvedValue(reply({ error: 'Validation failed', details: { current_password: 'Your current password is not correct' } }, false));
    await fill({ current: CURRENT, next: NEW, confirm: NEW });
    expect(await screen.findByText('Your current password is not correct')).toBeInTheDocument();
    expect(current()).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('status')).toHaveTextContent('');
  });

  it('shows a form error for a refusal without field errors, or a form-level one', async () => {
    authFetch.mockResolvedValueOnce(reply({ error: 'Your account signs in with the email link and has no password' }, false));
    await fill({ current: CURRENT, next: NEW, confirm: NEW });
    expect(await screen.findByText('Could not change your password. Try again.')).toBeInTheDocument();

    authFetch.mockResolvedValueOnce(reply({ error: 'Validation failed', details: { form: 'Send the current password' } }, false));
    await userEvent.type(current(), CURRENT);
    await userEvent.click(screen.getByRole('button', { name: 'Change password' }));
    expect(await screen.findByText('Could not change your password. Try again.')).toBeInTheDocument();
  });
});
