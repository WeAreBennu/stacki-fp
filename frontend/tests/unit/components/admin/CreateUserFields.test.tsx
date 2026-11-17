import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CreateUserFields } from '@/components/admin/CreateUserFields';
import type { CreateUserInput } from '@/lib/users/types';

const formData: CreateUserInput = {
  email: '',
  role: 'client',
  company_name: '',
};
const staffData: CreateUserInput = { ...formData, password: '', role: 'admin' };

describe('CreateUserFields', () => {
  it('renders all four fields for a staff role', () => {
    render(<CreateUserFields formData={staffData} onChange={vi.fn()} loading={false} mode="email_link" />);

    expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/role/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/company name/i)).toBeInTheDocument();
  });

  it.each(['admin', 'developer'] as const)('shows the password field and rules for %s', role => {
    render(<CreateUserFields formData={{ ...staffData, role, password: 'abc' }} onChange={vi.fn()} loading={false} mode="email_link" />);

    expect(screen.getByLabelText(/password/i)).toBeRequired();
    expect(screen.getByText(/^at least 12 characters, with/i)).toBeInTheDocument();
  });

  it('hides the password field and meter for a client and explains the email link', () => {
    render(<CreateUserFields formData={formData} onChange={vi.fn()} loading={false} mode="email_link" />);

    expect(screen.queryByLabelText(/password/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/^at least 12 characters, with/i)).not.toBeInTheDocument();
    expect(screen.getByText(/clients have no password/i)).toBeInTheDocument();
  });

  it('drops a typed password when the role changes to client', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<CreateUserFields formData={{ ...staffData, password: 'Secret123!abc' }} onChange={onChange} loading={false} mode="email_link" />);

    await user.selectOptions(screen.getByLabelText(/role/i), 'client');

    expect(onChange).toHaveBeenCalledWith({ ...staffData, role: 'client', password: undefined });
  });

  it('keeps the typed password when switching between staff roles', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<CreateUserFields formData={{ ...staffData, password: 'Secret123!abc' }} onChange={onChange} loading={false} mode="email_link" />);

    await user.selectOptions(screen.getByLabelText(/role/i), 'developer');

    expect(onChange).toHaveBeenCalledWith({ ...staffData, role: 'developer', password: 'Secret123!abc' });
  });

  it('shows an empty password field when none is set yet', () => {
    render(<CreateUserFields formData={{ ...staffData, password: undefined }} onChange={vi.fn()} loading={false} mode="email_link" />);

    expect(screen.getByLabelText(/password/i)).toHaveValue('');
  });

  it('reports an email change via onChange, preserving other fields', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(<CreateUserFields formData={formData} onChange={onChange} loading={false} mode="email_link" />);

    await user.type(screen.getByLabelText(/email/i), 'a');

    expect(onChange).toHaveBeenCalledWith({ ...formData, email: 'a' });
  });

  it('reports a password change via onChange', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(<CreateUserFields formData={staffData} onChange={onChange} loading={false} mode="email_link" />);

    await user.type(screen.getByLabelText(/password/i), 'x');

    expect(onChange).toHaveBeenCalledWith({ ...staffData, password: 'x' });
  });

  it('reports a role change via onChange', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(<CreateUserFields formData={formData} onChange={onChange} loading={false} mode="email_link" />);

    await user.selectOptions(screen.getByLabelText(/role/i), 'admin');

    expect(onChange).toHaveBeenCalledWith({ ...formData, role: 'admin' });
  });

  it('reports a company name change via onChange', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(<CreateUserFields formData={formData} onChange={onChange} loading={false} mode="email_link" />);

    await user.type(screen.getByLabelText(/company name/i), 'A');

    expect(onChange).toHaveBeenCalledWith({ ...formData, company_name: 'A' });
  });

  it('disables all fields while loading', () => {
    render(<CreateUserFields formData={staffData} onChange={vi.fn()} loading={true} mode="email_link" />);

    expect(screen.getByLabelText(/email/i)).toBeDisabled();
    expect(screen.getByLabelText(/password/i)).toBeDisabled();
    expect(screen.getByLabelText(/role/i)).toBeDisabled();
    expect(screen.getByLabelText(/company name/i)).toBeDisabled();
  });
});
