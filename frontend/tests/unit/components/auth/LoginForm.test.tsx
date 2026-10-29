// Unit tests for LoginForm component
// Part of Issue #56 - Add comprehensive test coverage

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LoginForm } from '@/components/auth/LoginForm';

// Mock Supabase client
vi.mock('@/lib/db/supabase', () => ({
  supabase: {
    auth: {
      signInWithPassword: vi.fn(),
      signOut: vi.fn(),
    },
  },
}));

const { redirectAfterSignIn } = vi.hoisted(() => ({ redirectAfterSignIn: vi.fn() }));
vi.mock('@/lib/auth/redirectAfterSignIn', () => ({ redirectAfterSignIn }));

import { supabase } from '@/lib/db/supabase';
const mockSignInWithPassword = supabase.auth.signInWithPassword as ReturnType<typeof vi.fn>;

// Mock window.location
delete (window as any).location;
window.location = { href: '' } as any;

describe('LoginForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.location.href = '';
  });

  it('should render email and password fields', () => {
    render(<LoginForm />);

    expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/password/i, { selector: 'input' })).toBeInTheDocument();
  });

  it('should render submit button', () => {
    render(<LoginForm />);

    expect(screen.getByRole('button', { name: /sign in/i })).toBeInTheDocument();
  });

  it('never shows test credentials or a real account as a hint', () => {
    render(<LoginForm />);

    expect(screen.queryByText(/test credentials/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/DevPassword123!/)).not.toBeInTheDocument();
    expect(screen.getByLabelText(/email/i)).toHaveAttribute('placeholder', 'you@company.com');
  });

  it('should update email field on input', async () => {
    const user = userEvent.setup();
    render(<LoginForm />);

    const emailInput = screen.getByLabelText(/email/i) as HTMLInputElement;
    await user.type(emailInput, 'test@example.com');

    expect(emailInput.value).toBe('test@example.com');
  });

  it('should update password field on input', async () => {
    const user = userEvent.setup();
    render(<LoginForm />);

    const passwordInput = screen.getByLabelText(/password/i, { selector: 'input' }) as HTMLInputElement;
    await user.type(passwordInput, 'password123');

    expect(passwordInput.value).toBe('password123');
  });

  it('should call signInWithPassword on form submit', async () => {
    const user = userEvent.setup();
    mockSignInWithPassword.mockResolvedValue({
      data: { user: { id: '123' } },
      error: null,
    });

    render(<LoginForm />);

    await user.type(screen.getByLabelText(/email/i), 'dev@qp.local');
    await user.type(screen.getByLabelText(/password/i, { selector: 'input' }), 'DevPassword123!');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(mockSignInWithPassword).toHaveBeenCalledWith({
        email: 'dev@qp.local',
        password: 'DevPassword123!',
      });
    });
  });

  it('should redirect to /admin/users on successful login', async () => {
    const user = userEvent.setup();
    redirectAfterSignIn.mockResolvedValue({ ok: true, destination: '/admin/users' });
    mockSignInWithPassword.mockResolvedValue({
      data: { user: { id: '123' } },
      error: null,
    });

    render(<LoginForm />);

    await user.type(screen.getByLabelText(/email/i), 'dev@qp.local');
    await user.type(screen.getByLabelText(/password/i, { selector: 'input' }), 'DevPassword123!');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(window.location.href).toBe('/admin/users');
    });
    expect(screen.getByRole('status')).toHaveTextContent('Signed in. Opening the portal...');
  });

  it('should display error message on login failure', async () => {
    const user = userEvent.setup();
    mockSignInWithPassword.mockResolvedValue({
      data: { user: null },
      error: { message: 'Invalid credentials' },
    });

    render(<LoginForm />);

    await user.type(screen.getByLabelText(/email/i), 'wrong@example.com');
    await user.type(screen.getByLabelText(/password/i, { selector: 'input' }), 'wrongpassword');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(screen.getByText(/invalid credentials/i)).toBeInTheDocument();
    });
  });

  it('should display success message on successful login', async () => {
    const user = userEvent.setup();
    mockSignInWithPassword.mockResolvedValue({
      data: { user: { id: '123' } },
      error: null,
    });

    render(<LoginForm />);

    await user.type(screen.getByLabelText(/email/i), 'dev@qp.local');
    await user.type(screen.getByLabelText(/password/i, { selector: 'input' }), 'DevPassword123!');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(screen.getByText(/^Signed in. Opening/)).toBeInTheDocument();
    });
  });

  it('should disable form fields while loading', async () => {
    const user = userEvent.setup();
    mockSignInWithPassword.mockImplementation(
      () => new Promise((resolve) => setTimeout(() => resolve({ data: { user: { id: '123' } }, error: null }), 100))
    );

    render(<LoginForm />);

    await user.type(screen.getByLabelText(/email/i), 'dev@qp.local');
    await user.type(screen.getByLabelText(/password/i, { selector: 'input' }), 'DevPassword123!');
    
    const submitButton = screen.getByRole('button', { name: /sign in/i });
    await user.click(submitButton);

    // Check that button shows loading state
    expect(screen.getByRole('button', { name: /signing in/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/email/i)).toBeDisabled();
    expect(screen.getByLabelText(/password/i, { selector: 'input' })).toBeDisabled();
  });

  it('should switch to the magic link tab and hide the password form', async () => {
    const user = userEvent.setup();
    render(<LoginForm />);

    await user.click(screen.getByRole('tab', { name: /magic link/i }));

    expect(screen.getByRole('button', { name: /send magic link/i })).toBeInTheDocument();
    expect(screen.queryByLabelText(/password/i, { selector: 'input' })).not.toBeInTheDocument();
  });

  it('should handle unexpected errors gracefully', async () => {
    const user = userEvent.setup();
    mockSignInWithPassword.mockRejectedValue(new Error('Network error'));

    render(<LoginForm />);

    await user.type(screen.getByLabelText(/email/i), 'dev@qp.local');
    await user.type(screen.getByLabelText(/password/i, { selector: 'input' }), 'DevPassword123!');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(screen.getByText(/network error/i)).toBeInTheDocument();
    });
  });
  it('routes by role: a client who signs in with a password lands on /forms (#98)', async () => {
    const user = userEvent.setup();
    redirectAfterSignIn.mockResolvedValue({ ok: true, destination: '/forms' });
    mockSignInWithPassword.mockResolvedValue({ data: { user: { id: '123' } }, error: null });

    render(<LoginForm />);
    await user.type(screen.getByLabelText(/email/i), 'client@example.com');
    await user.type(screen.getByLabelText(/password/i, { selector: 'input' }), 'pw');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => expect(window.location.href).toBe('/forms'));
    expect(screen.getByRole('status')).toHaveTextContent('Signed in. Opening your build sheets...');
  });

  it('signs out and explains when the account is deactivated, without redirecting', async () => {
    const user = userEvent.setup();
    redirectAfterSignIn.mockResolvedValue({ ok: false, reason: 'deactivated' });
    mockSignInWithPassword.mockResolvedValue({ data: { user: { id: '123' } }, error: null });

    render(<LoginForm />);
    await user.type(screen.getByLabelText(/email/i), 'admin3@qp.local');
    await user.type(screen.getByLabelText(/password/i, { selector: 'input' }), 'pw');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('This account is deactivated');
    expect(screen.queryByText(/^Signed in. Opening/)).not.toBeInTheDocument();
    expect(supabase.auth.signOut).toHaveBeenCalled();
    expect(window.location.href).toBe('');
  });

  it('signs out and gives the generic message for an unrelated verification failure (not deactivation)', async () => {
    const user = userEvent.setup();
    redirectAfterSignIn.mockResolvedValue({ ok: false, reason: 'unverified' });
    mockSignInWithPassword.mockResolvedValue({ data: { user: { id: '123' } }, error: null });

    render(<LoginForm />);
    await user.type(screen.getByLabelText(/email/i), 'dev@qp.local');
    await user.type(screen.getByLabelText(/password/i, { selector: 'input' }), 'pw');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Could not verify your account. Contact QP if this continues.');
    expect(screen.queryByText(/deactivated/i)).not.toBeInTheDocument();
    expect(supabase.auth.signOut).toHaveBeenCalled();
    expect(window.location.href).toBe('');
  });

  it('associates the error alert with the form via aria-describedby', async () => {
    const user = userEvent.setup();
    redirectAfterSignIn.mockResolvedValue({ ok: false, reason: 'deactivated' });
    mockSignInWithPassword.mockResolvedValue({ data: { user: { id: '123' } }, error: null });

    const { container } = render(<LoginForm />);
    await user.type(screen.getByLabelText(/email/i), 'admin3@qp.local');
    await user.type(screen.getByLabelText(/password/i, { selector: 'input' }), 'pw');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    const alert = await screen.findByRole('alert');
    const form = container.querySelector('form')!;
    expect(form.getAttribute('aria-describedby')).toBe(alert.id);
    expect(alert.id).toBeTruthy();
  });
});
