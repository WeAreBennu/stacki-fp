import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CreateUserFields } from '@/components/admin/CreateUserFields';
import type { CreateUserInput } from '@/lib/users/types';

const ACME_ID = '3f1f8e8e-1a2b-4c3d-9e8f-0a1b2c3d4e5f';
vi.mock('@/components/admin/useCompanyOptions', () => ({
  useCompanyOptions: () => ({ options: [{ id: '3f1f8e8e-1a2b-4c3d-9e8f-0a1b2c3d4e5f', name: 'Acme Corp', is_active: true }] }),
}));

const formData: CreateUserInput = {
  email: '',
  role: 'client',
  company_id: '',
};
const staffData: CreateUserInput = { ...formData, password: '', role: 'admin' };

describe('CreateUserFields', () => {
  it('renders all four fields for a staff role', () => {
    render(<CreateUserFields formData={staffData} onChange={vi.fn()} loading={false} mode="email_link" />);

    expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/role/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/company/i)).not.toBeRequired();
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

  it('reports a company choice via onChange, required for a client', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(<CreateUserFields formData={formData} onChange={onChange} loading={false} mode="email_link" />);

    expect(screen.getByLabelText(/company/i)).toBeRequired();
    await user.selectOptions(screen.getByLabelText(/company/i), 'Acme Corp');

    expect(onChange).toHaveBeenCalledWith({ ...formData, company_id: ACME_ID });
  });

  it('shows no company chosen when the form has none', () => {
    render(<CreateUserFields formData={{ email: '', role: 'client' }} onChange={vi.fn()} loading={false} mode="email_link" />);
    expect(screen.getByLabelText(/company/i)).toHaveValue('');
  });

  it('disables all fields while loading', () => {
    render(<CreateUserFields formData={staffData} onChange={vi.fn()} loading={true} mode="email_link" />);

    expect(screen.getByLabelText(/email/i)).toBeDisabled();
    expect(screen.getByLabelText(/password/i)).toBeDisabled();
    expect(screen.getByLabelText(/role/i)).toBeDisabled();
    expect(screen.getByLabelText(/company/i)).toBeDisabled();
  });
});
