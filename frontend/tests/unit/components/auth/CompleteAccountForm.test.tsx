import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const { authFetch } = vi.hoisted(() => ({ authFetch: vi.fn() }));
vi.mock('@/lib/db/authFetch', () => ({ authFetch }));

import { CompleteAccountForm } from '@/components/auth/CompleteAccountForm';

const loaded = { email: 'client1@acme.example.com', first_name: null, last_name: null, company_name: 'Acme', job_title: null };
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

  it('shows the signed-in email and pre-fills the company set by the admin', async () => {
    await renderLoaded();
    expect(authFetch).toHaveBeenCalledWith('/api/profile');
    expect(screen.getByText('client1@acme.example.com')).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: /company/i })).toHaveValue('Acme');
  });

  it('labels every field and marks the required ones', async () => {
    await renderLoaded();
    for (const name of [/first name/i, /last name/i, /company/i]) {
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
    expect(JSON.parse(options.body)).toEqual({ first_name: 'Ada', last_name: 'Lovelace', company_name: 'Acme', job_title: 'Engineer' });
  });

  it('shows server-side field errors next to the field', async () => {
    const first = await renderLoaded();
    await userEvent.type(first, 'Ada');
    await userEvent.type(screen.getByRole('textbox', { name: /last name/i }), 'Lovelace');
    authFetch.mockResolvedValueOnce(reply({ error: 'Validation failed', details: { company_name: 'Company is required' } }, false));
    await userEvent.click(screen.getByRole('button', { name: /save and continue/i }));

    expect(await screen.findByText('Company is required')).toBeInTheDocument();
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

  it('shows an error when the account cannot be loaded', async () => {
    authFetch.mockResolvedValueOnce(reply({}, false));
    render(<CompleteAccountForm />);
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not load your account');
  });
});
