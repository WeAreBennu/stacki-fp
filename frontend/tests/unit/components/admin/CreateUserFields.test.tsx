import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CreateUserFields } from '@/components/admin/CreateUserFields';
import type { CreateUserInput } from '@/lib/users/types';

const formData: CreateUserInput = {
  email: '',
  password: '',
  role: 'client',
  company_name: '',
};

describe('CreateUserFields', () => {
  it('renders all four fields', () => {
    render(<CreateUserFields formData={formData} onChange={vi.fn()} loading={false} />);

    expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/role/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/company name/i)).toBeInTheDocument();
  });

  it('reports an email change via onChange, preserving other fields', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(<CreateUserFields formData={formData} onChange={onChange} loading={false} />);

    await user.type(screen.getByLabelText(/email/i), 'a');

    expect(onChange).toHaveBeenCalledWith({ ...formData, email: 'a' });
  });

  it('reports a password change via onChange', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(<CreateUserFields formData={formData} onChange={onChange} loading={false} />);

    await user.type(screen.getByLabelText(/password/i), 'x');

    expect(onChange).toHaveBeenCalledWith({ ...formData, password: 'x' });
  });

  it('reports a role change via onChange', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(<CreateUserFields formData={formData} onChange={onChange} loading={false} />);

    await user.selectOptions(screen.getByLabelText(/role/i), 'admin');

    expect(onChange).toHaveBeenCalledWith({ ...formData, role: 'admin' });
  });

  it('reports a company name change via onChange', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(<CreateUserFields formData={formData} onChange={onChange} loading={false} />);

    await user.type(screen.getByLabelText(/company name/i), 'A');

    expect(onChange).toHaveBeenCalledWith({ ...formData, company_name: 'A' });
  });

  it('disables all fields while loading', () => {
    render(<CreateUserFields formData={formData} onChange={vi.fn()} loading={true} />);

    expect(screen.getByLabelText(/email/i)).toBeDisabled();
    expect(screen.getByLabelText(/password/i)).toBeDisabled();
    expect(screen.getByLabelText(/role/i)).toBeDisabled();
    expect(screen.getByLabelText(/company name/i)).toBeDisabled();
  });
});
