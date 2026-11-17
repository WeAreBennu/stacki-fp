// Unit tests for CreateUserDialog component
// Part of Issue #56 - Add comprehensive test coverage

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CreateUserDialog } from '@/components/admin/CreateUserDialog';

// Mock fetch
global.fetch = vi.fn();

describe('CreateUserDialog', () => {
  const mockOnClose = vi.fn();
  const mockOnSuccess = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should not render when open is false', () => {
    const { container } = render(
      <CreateUserDialog open={false} onClose={mockOnClose} onSuccess={mockOnSuccess} mode="email_link" />
    );
    expect(container.firstChild).toBeNull();
  });

  it('should render dialog when open is true', () => {
    render(<CreateUserDialog open={true} onClose={mockOnClose} onSuccess={mockOnSuccess} mode="email_link" />);
    expect(screen.getByRole('dialog', { name: 'Create user' })).toBeInTheDocument();
  });

  it('should render all form fields', () => {
    render(<CreateUserDialog open={true} onClose={mockOnClose} onSuccess={mockOnSuccess} mode="email_link" />);

    expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/role/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/company name/i)).toBeInTheDocument();
  });

  it('should show no password field for the default client role', () => {
    render(<CreateUserDialog open={true} onClose={mockOnClose} onSuccess={mockOnSuccess} mode="email_link" />);

    expect(screen.queryByLabelText(/password/i)).not.toBeInTheDocument();
  });

  it('should show the password field and strength meter once a staff role is chosen', async () => {
    const user = userEvent.setup();
    render(<CreateUserDialog open={true} onClose={mockOnClose} onSuccess={mockOnSuccess} mode="email_link" />);

    await user.selectOptions(screen.getByLabelText(/role/i), 'developer');
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument();
    expect(screen.getByText(/^at least 12 characters, with/i)).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText(/role/i), 'client');
    expect(screen.queryByLabelText(/password/i)).not.toBeInTheDocument();
  });

  it('should send a client without any password', async () => {
    const user = userEvent.setup();
    (global.fetch as any).mockResolvedValueOnce({ ok: true, json: async () => ({ id: '1' }) });
    render(<CreateUserDialog open={true} onClose={mockOnClose} onSuccess={mockOnSuccess} mode="email_link" />);

    await user.selectOptions(screen.getByLabelText(/role/i), 'admin');
    await user.type(screen.getByLabelText(/password/i), 'SecurePass123!');
    await user.selectOptions(screen.getByLabelText(/role/i), 'client');
    await user.type(screen.getByLabelText(/email/i), 'client@example.com');
    await user.click(screen.getByRole('button', { name: /create user/i }));

    await waitFor(() => expect(global.fetch).toHaveBeenCalled());
    const [, options] = (global.fetch as any).mock.calls[0];
    expect(JSON.parse(options.body)).toEqual({ email: 'client@example.com', role: 'client', company_name: '' });
  });

  it('should render cancel and create buttons', () => {
    render(<CreateUserDialog open={true} onClose={mockOnClose} onSuccess={mockOnSuccess} mode="email_link" />);

    expect(screen.getByRole('button', { name: /cancel/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /create user/i })).toBeInTheDocument();
  });

  it('should call onClose when cancel button is clicked', async () => {
    const user = userEvent.setup();
    render(<CreateUserDialog open={true} onClose={mockOnClose} onSuccess={mockOnSuccess} mode="email_link" />);

    await user.click(screen.getByRole('button', { name: /cancel/i }));
    expect(mockOnClose).toHaveBeenCalledTimes(1);
  });

  it('should update email field on input', async () => {
    const user = userEvent.setup();
    render(<CreateUserDialog open={true} onClose={mockOnClose} onSuccess={mockOnSuccess} mode="email_link" />);

    const emailInput = screen.getByLabelText(/email/i) as HTMLInputElement;
    await user.type(emailInput, 'newuser@example.com');

    expect(emailInput.value).toBe('newuser@example.com');
  });

  it('should update password field on input', async () => {
    const user = userEvent.setup();
    render(<CreateUserDialog open={true} onClose={mockOnClose} onSuccess={mockOnSuccess} mode="email_link" />);

    await user.selectOptions(screen.getByLabelText(/role/i), 'admin');
    const passwordInput = screen.getByLabelText(/password/i) as HTMLInputElement;
    await user.type(passwordInput, 'SecurePass123!');

    expect(passwordInput.value).toBe('SecurePass123!');
  });

  it('should update role field on selection', async () => {
    const user = userEvent.setup();
    render(<CreateUserDialog open={true} onClose={mockOnClose} onSuccess={mockOnSuccess} mode="email_link" />);

    const roleSelect = screen.getByLabelText(/role/i) as HTMLSelectElement;
    await user.selectOptions(roleSelect, 'admin');

    expect(roleSelect.value).toBe('admin');
  });

  it('should update company name field on input', async () => {
    const user = userEvent.setup();
    render(<CreateUserDialog open={true} onClose={mockOnClose} onSuccess={mockOnSuccess} mode="email_link" />);

    const companyInput = screen.getByLabelText(/company name/i) as HTMLInputElement;
    await user.type(companyInput, 'Acme Corp');

    expect(companyInput.value).toBe('Acme Corp');
  });

  it('should submit form with correct data', async () => {
    const user = userEvent.setup();
    (global.fetch as any).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ id: '123', email: 'newuser@example.com' }),
    });

    render(<CreateUserDialog open={true} onClose={mockOnClose} onSuccess={mockOnSuccess} mode="email_link" />);

    await user.type(screen.getByLabelText(/email/i), 'newuser@example.com');
    await user.selectOptions(screen.getByLabelText(/role/i), 'admin');
    await user.type(screen.getByLabelText(/password/i), 'SecurePass123!');
    await user.type(screen.getByLabelText(/company name/i), 'Acme Corp');

    await user.click(screen.getByRole('button', { name: /create user/i }));

    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith(
        '/api/users',
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify({
            email: 'newuser@example.com',
            role: 'admin',
            company_name: 'Acme Corp',
            password: 'SecurePass123!',
          }),
        })
      );
      const [, options] = (global.fetch as any).mock.calls[0];
      expect(new Headers(options.headers).get('Content-Type')).toBe('application/json');
    });
  });

  it('should call onSuccess after successful submission', async () => {
    const user = userEvent.setup();
    (global.fetch as any).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ id: '123', email: 'newuser@example.com' }),
    });

    render(<CreateUserDialog open={true} onClose={mockOnClose} onSuccess={mockOnSuccess} mode="email_link" />);

    await user.type(screen.getByLabelText(/email/i), 'newuser@example.com');
    await user.click(screen.getByRole('button', { name: /create user/i }));

    await waitFor(() => {
      expect(mockOnSuccess).toHaveBeenCalledTimes(1);
    });
  });

  it('should display error message on submission failure', async () => {
    const user = userEvent.setup();
    (global.fetch as any).mockResolvedValueOnce({
      ok: false,
      json: async () => ({ error: 'Email already exists' }),
    });

    render(<CreateUserDialog open={true} onClose={mockOnClose} onSuccess={mockOnSuccess} mode="email_link" />);

    await user.type(screen.getByLabelText(/email/i), 'existing@example.com');
    await user.click(screen.getByRole('button', { name: /create user/i }));

    await waitFor(() => {
      expect(screen.getByText(/email already exists/i)).toBeInTheDocument();
    });
  });

  it('should disable form fields while submitting', async () => {
    const user = userEvent.setup();
    (global.fetch as any).mockImplementation(
      () => new Promise((resolve) => setTimeout(() => resolve({ ok: true, json: async () => ({}) }), 100))
    );

    render(<CreateUserDialog open={true} onClose={mockOnClose} onSuccess={mockOnSuccess} mode="email_link" />);

    await user.type(screen.getByLabelText(/email/i), 'newuser@example.com');

    const submitButton = screen.getByRole('button', { name: /create user/i });
    await user.click(submitButton);

    expect(screen.getByRole('button', { name: /creating/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/email/i)).toBeDisabled();
    expect(screen.getByLabelText(/role/i)).toBeDisabled();
  });

  it('should handle network errors gracefully', async () => {
    const user = userEvent.setup();
    (global.fetch as any).mockRejectedValueOnce(new Error('Network error'));

    render(<CreateUserDialog open={true} onClose={mockOnClose} onSuccess={mockOnSuccess} mode="email_link" />);

    await user.type(screen.getByLabelText(/email/i), 'newuser@example.com');
    await user.click(screen.getByRole('button', { name: /create user/i }));

    await waitFor(() => {
      expect(screen.getByText(/network error/i)).toBeInTheDocument();
    });
  });

  it('should default role to client', () => {
    render(<CreateUserDialog open={true} onClose={mockOnClose} onSuccess={mockOnSuccess} mode="email_link" />);

    const roleSelect = screen.getByLabelText(/role/i) as HTMLSelectElement;
    expect(roleSelect.value).toBe('client');
  });

  it('should have all role options available', () => {
    render(<CreateUserDialog open={true} onClose={mockOnClose} onSuccess={mockOnSuccess} mode="email_link" />);

    const roleSelect = screen.getByLabelText(/role/i);
    expect(roleSelect).toHaveTextContent('Client');
    expect(roleSelect).toHaveTextContent('Admin');
    expect(roleSelect).toHaveTextContent('Developer');
  });
});
