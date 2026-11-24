import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const { authFetch } = vi.hoisted(() => ({ authFetch: vi.fn() }));
vi.mock('@/lib/db/authFetch', () => ({ authFetch }));

import { CompleteAccountForm } from '@/components/auth/CompleteAccountForm';

const loaded = { email: 'client1@acme.example.com', first_name: null, last_name: null, company: 'Acme', job_title: null };
const reply = (body: unknown, ok = true) => ({ ok, json: async () => body });

async function renderLoaded() {
  authFetch.mockResolvedValueOnce(reply(loaded));
  render(<CompleteAccountForm />);
  return screen.findByRole('textbox', { name: /first name/i });
}

describe('CompleteAccountForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    Object.defineProperty(window, 'location', { value: { href: '' }, writable: true });
  });

  it('shows the signed-in email and the company set by the admin, which is not editable', async () => {
    await renderLoaded();
    expect(authFetch).toHaveBeenCalledWith('/api/profile');
    expect(screen.getByText('client1@acme.example.com')).toBeInTheDocument();
    expect(screen.getByText(/for Acme/)).toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: /company/i })).not.toBeInTheDocument();
  });

  it('names no company for a user without one', async () => {
    authFetch.mockResolvedValueOnce(reply({ ...loaded, company: undefined }));
    render(<CompleteAccountForm />);
    expect(await screen.findByText('client1@acme.example.com')).toBeInTheDocument();
    expect(screen.queryByText(/ for /)).not.toBeInTheDocument();
  });

  it('labels every field and marks the required ones', async () => {
    await renderLoaded();
    for (const name of [/first name/i, /last name/i]) {
      expect(screen.getByRole('textbox', { name })).toBeRequired();
    }
    expect(screen.getByRole('textbox', { name: /job title/i })).not.toBeRequired();
  });

  it('shows field errors and does not save when required fields are empty', async () => {
    await renderLoaded();
    await userEvent.click(screen.getByRole('button', { name: /save and continue/i }));
    const first = screen.getByRole('textbox', { name: /first name/i });
    expect(first).toHaveAttribute('aria-invalid', 'true');
    expect(first).toHaveAccessibleDescription('First name is required');
    expect(authFetch).toHaveBeenCalledTimes(1);
  });

  it('saves the account and continues to /forms', async () => {
    const first = await renderLoaded();
    await userEvent.type(first, 'Ada');
    await userEvent.type(screen.getByRole('textbox', { name: /last name/i }), 'Lovelace');
    await userEvent.type(screen.getByRole('textbox', { name: /job title/i }), 'Engineer');
    authFetch.mockResolvedValueOnce(reply({ profileComplete: true }));
    await userEvent.click(screen.getByRole('button', { name: /save and continue/i }));

    await waitFor(() => expect(window.location.href).toBe('/forms'));
    const [url, options] = authFetch.mock.calls[1];
    expect(url).toBe('/api/profile');
    expect(options.method).toBe('PUT');
    expect(JSON.parse(options.body)).toEqual({ first_name: 'Ada', last_name: 'Lovelace', job_title: 'Engineer' });
  });

  it('shows server-side field errors next to the field', async () => {
    const first = await renderLoaded();
    await userEvent.type(first, 'Ada');
    await userEvent.type(screen.getByRole('textbox', { name: /last name/i }), 'Lovelace');
    authFetch.mockResolvedValueOnce(reply({ error: 'Validation failed', details: { last_name: 'Last name is required' } }, false));
    await userEvent.click(screen.getByRole('button', { name: /save and continue/i }));

    expect(await screen.findByText('Last name is required')).toBeInTheDocument();
    expect(window.location.href).toBe('');
  });

  it('shows a general error when saving fails without details', async () => {
    const first = await renderLoaded();
    await userEvent.type(first, 'Ada');
    await userEvent.type(screen.getByRole('textbox', { name: /last name/i }), 'Lovelace');
    authFetch.mockResolvedValueOnce(reply({ error: 'An unexpected error occurred. Please try again.' }, false));
    await userEvent.click(screen.getByRole('button', { name: /save and continue/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Could not save your account');
  });

  it('asks for no new password unless an admin set one', async () => {
    await renderLoaded();
    expect(screen.queryByLabelText(/new password/i)).not.toBeInTheDocument();
  });

  describe('after an admin set a temporary password', () => {
    const STRONG = 'Brand-New-Pass1';

    async function renderFlagged() {
      authFetch.mockResolvedValueOnce(reply({ ...loaded, first_name: 'Ada', last_name: 'Lovelace', mustChangePassword: true }));
      render(<CompleteAccountForm />);
      return screen.findByLabelText(/^new password/i);
    }

    it('asks for a new password twice, with the rules', async () => {
      await renderFlagged();
      expect(screen.getByRole('group', { name: 'Choose your new password' })).toBeInTheDocument();
      expect(screen.getByLabelText(/confirm new password/i)).toHaveAttribute('type', 'password');
      expect(screen.getByText(/at least 12 characters/i)).toBeInTheDocument();
    });

    it('checks strength and the confirmation before saving', async () => {
      const password = await renderFlagged();
      await userEvent.type(password, 'short');
      await userEvent.click(screen.getByRole('button', { name: /save and continue/i }));
      expect(await screen.findByText('Password must be at least 12 characters')).toBeInTheDocument();

      await userEvent.clear(password);
      await userEvent.type(password, STRONG);
      await userEvent.type(screen.getByLabelText(/confirm new password/i), `${STRONG}x`);
      await userEvent.click(screen.getByRole('button', { name: /save and continue/i }));
      expect(await screen.findByText('The passwords do not match')).toBeInTheDocument();
      expect(authFetch).toHaveBeenCalledTimes(1);
    });

    it('sends the new password with the details, then goes to the home the server names', async () => {
      const password = await renderFlagged();
      await userEvent.type(password, STRONG);
      await userEvent.type(screen.getByLabelText(/confirm new password/i), STRONG);
      authFetch.mockResolvedValueOnce(reply({ profileComplete: true, home: '/admin/users' }));
      await userEvent.click(screen.getByRole('button', { name: /save and continue/i }));

      await waitFor(() => expect(window.location.href).toBe('/admin/users'));
      expect(JSON.parse(authFetch.mock.calls[1][1].body)).toEqual({
        first_name: 'Ada',
        last_name: 'Lovelace',
        job_title: null,
        new_password: STRONG,
      });
    });

    it('shows the server refusing the temporary password next to the field', async () => {
      const password = await renderFlagged();
      await userEvent.type(password, STRONG);
      await userEvent.type(screen.getByLabelText(/confirm new password/i), STRONG);
      authFetch.mockResolvedValueOnce(
        reply({ error: 'Validation failed', details: { new_password: 'Choose a password different from the temporary one' } }, false)
      );
      await userEvent.click(screen.getByRole('button', { name: /save and continue/i }));

      expect(await screen.findByText('Choose a password different from the temporary one')).toBeInTheDocument();
    });
  });

  it('shows an error when the account cannot be loaded', async () => {
    authFetch.mockResolvedValueOnce(reply({}, false));
    render(<CompleteAccountForm />);
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not load your account');
  });
});
