import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const { authFetch } = vi.hoisted(() => ({ authFetch: vi.fn() }));
vi.mock('@/lib/db/authFetch', () => ({ authFetch }));

import { MyAccountForm } from '@/components/account/MyAccountForm';

const loaded = { email: 'a@qp.local', first_name: 'Ada', last_name: 'Lovelace', company: 'QP', job_title: null };
const reply = (body: unknown, ok = true) => ({ ok, json: async () => body });
const save = () => userEvent.click(screen.getByRole('button', { name: 'Save changes' }));

async function renderLoaded() {
  authFetch.mockResolvedValueOnce(reply(loaded));
  render(<MyAccountForm email="a@qp.local" roleLabel="Admin" />);
  return screen.findByRole('textbox', { name: /first name/i });
}

describe('MyAccountForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    Object.defineProperty(window, 'location', { value: { href: '' }, writable: true });
  });

  it('shows a loading message until the account arrives', () => {
    authFetch.mockReturnValueOnce(new Promise(() => {}));
    render(<MyAccountForm email="a@qp.local" roleLabel="Admin" />);
    expect(screen.getByText('Loading your account...')).toBeInTheDocument();
  });

  it('shows email, role and company as read-only text, not inputs', async () => {
    await renderLoaded();
    const readOnly = screen.getByRole('list', { name: 'Managed by QP' });
    expect(within(readOnly).getByText('a@qp.local')).toBeInTheDocument();
    expect(within(readOnly).getByText('Admin')).toBeInTheDocument();
    expect(within(readOnly).getByText('QP')).toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: /company/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: /email/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: /role/i })).not.toBeInTheDocument();
  });

  it('shows "None" for a user without a company', async () => {
    authFetch.mockResolvedValueOnce(reply({ ...loaded, company: undefined }));
    render(<MyAccountForm email="a@qp.local" roleLabel="Admin" />);
    const readOnly = await screen.findByRole('list', { name: 'Managed by QP' });
    expect(await within(readOnly).findByText('None')).toBeInTheDocument();
  });

  it('pre-fills the editable fields from the saved account', async () => {
    const first = await renderLoaded();
    expect(authFetch).toHaveBeenCalledWith('/api/profile');
    expect(first).toHaveValue('Ada');
    expect(screen.getByRole('textbox', { name: /job title/i })).toHaveValue('');
  });

  it('saves only the editable fields, stays on the page and announces the save', async () => {
    await renderLoaded();
    await userEvent.type(screen.getByRole('textbox', { name: /job title/i }), ' Engineer ');
    authFetch.mockResolvedValueOnce(reply({ ...loaded, job_title: 'Engineer', profileComplete: true, home: '/admin/users' }));
    await save();

    expect(await screen.findByRole('status')).toHaveTextContent('Your changes are saved.');
    expect(JSON.parse(authFetch.mock.calls[1][1].body)).toEqual({
      first_name: 'Ada', last_name: 'Lovelace', job_title: 'Engineer',
    });
    expect(screen.getByRole('textbox', { name: /job title/i })).toHaveValue('Engineer');
    expect(window.location.href).toBe('');
  });

  it('shows field errors, marks the field invalid and does not save', async () => {
    const first = await renderLoaded();
    await userEvent.clear(first);
    await save();
    expect(first).toHaveAttribute('aria-invalid', 'true');
    expect(first).toHaveAccessibleDescription('First name is required');
    expect(authFetch).toHaveBeenCalledTimes(1);
  });

  it('clears the saved message when the next save starts', async () => {
    const first = await renderLoaded();
    authFetch.mockResolvedValueOnce(reply(loaded));
    await save();
    expect(await screen.findByText('Your changes are saved.')).toBeInTheDocument();
    await userEvent.clear(first);
    await save();
    expect(screen.getByRole('status')).toHaveTextContent('');
  });

  it('shows server-side field errors next to the field', async () => {
    await renderLoaded();
    authFetch.mockResolvedValueOnce(reply({ error: 'Validation failed', details: { last_name: 'Last name is required' } }, false));
    await save();
    expect(await screen.findByText('Last name is required')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeEnabled();
  });

  it('shows a general error when saving fails without details', async () => {
    await renderLoaded();
    authFetch.mockResolvedValueOnce(reply({ error: 'An unexpected error occurred.' }, false));
    await save();
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not save your changes. Try again.');
  });

  it('shows an error when the account cannot be loaded', async () => {
    authFetch.mockResolvedValueOnce(reply({}, false));
    render(<MyAccountForm email="a@qp.local" roleLabel="Client" />);
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not load your account');
    expect(screen.queryByRole('button', { name: 'Save changes' })).not.toBeInTheDocument();
  });
});
