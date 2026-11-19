import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ForgotPasswordForm } from '@/components/auth/ForgotPasswordForm';

const SENT = 'If that email has an account, a reset link is on its way.';
const reply = (body: unknown, ok = true) => ({ ok, json: async () => body });
const fetchMock = vi.fn();

async function submit(email: string) {
  render(<ForgotPasswordForm />);
  if (email) await userEvent.type(screen.getByLabelText(/^email/i), email);
  await userEvent.click(screen.getByRole('button', { name: 'Send reset link' }));
}

describe('ForgotPasswordForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal('fetch', fetchMock);
  });

  it('posts the email and announces the same neutral message', async () => {
    fetchMock.mockResolvedValue(reply({ message: SENT }));
    await submit('Pat@Example.com');
    expect(fetchMock).toHaveBeenCalledWith('/api/auth/password-reset', expect.objectContaining({
      method: 'POST',
      body: JSON.stringify({ email: 'pat@example.com' }),
    }));
    expect(await screen.findByRole('status')).toHaveTextContent(SENT);
    expect(screen.queryByRole('button', { name: 'Send reset link' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to sign in' })).toHaveAttribute('href', '/auth/login');
  });

  it('marks a malformed email invalid without calling the server', async () => {
    await submit('nope');
    const input = screen.getByLabelText(/^email/i);
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAttribute('aria-describedby', 'email-error');
    expect(screen.getByRole('alert')).toHaveTextContent('Enter a valid email');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('shows the field error the server gave', async () => {
    fetchMock.mockResolvedValue(reply({ error: 'Validation failed', details: { email: 'Email must be less than 255 characters' } }, false));
    await submit('pat@example.com');
    expect(await screen.findByText('Email must be less than 255 characters')).toBeInTheDocument();
  });

  it('says so when the request could not be sent, and keeps the form', async () => {
    fetchMock.mockRejectedValue(new TypeError('offline'));
    await submit('pat@example.com');
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not send the request. Check your connection and try again.');
    expect(screen.getByRole('button', { name: 'Send reset link' })).toBeEnabled();
  });
});
