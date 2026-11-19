// The add/edit company dialog (#198): checks, refusals and the field errors.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const { authFetch } = vi.hoisted(() => ({ authFetch: vi.fn() }));
vi.mock('@/lib/db/authFetch', () => ({ authFetch }));

import { CompanyFormDialog } from '@/components/admin/companies/CompanyFormDialog';
import { ACME } from '../../../lib/companies/fakeStore';

const reply = (body: unknown, ok = true, status = ok ? 200 : 400) => ({ ok, status, json: async () => body });

function setup(company = null as typeof ACME | null) {
  const onSaved = vi.fn();
  const onCancel = vi.fn();
  render(<CompanyFormDialog company={company} onSaved={onSaved} onCancel={onCancel} />);
  return { onSaved, onCancel, user: userEvent.setup() };
}

beforeEach(() => vi.clearAllMocks());

describe('CompanyFormDialog', () => {
  it('groups the fields and marks only the name required', () => {
    setup();
    for (const legend of ['Company', 'Billing address', 'Shipping address', 'Notes']) {
      expect(screen.getByRole('group', { name: legend })).toBeInTheDocument();
    }
    expect(screen.getByRole('textbox', { name: /Company name/ })).toBeRequired();
    expect(screen.getByRole('textbox', { name: 'Main phone' })).not.toBeRequired();
  });

  it('marks invalid fields before sending anything', async () => {
    const { user } = setup();
    fireEvent.change(screen.getByRole('textbox', { name: 'Notes' }), { target: { value: 'x'.repeat(2001) } });
    await user.click(screen.getByRole('button', { name: 'Add company' }));
    expect(screen.getByRole('textbox', { name: /Company name/ })).toHaveAccessibleDescription('Company name is required');
    const notes = screen.getByRole('textbox', { name: 'Notes' });
    expect(notes).toHaveAttribute('aria-invalid', 'true');
    expect(notes).toHaveAccessibleDescription('Notes must be 2000 characters or fewer');
    expect(authFetch).not.toHaveBeenCalled();
  });

  it('shows a name another company has on the name field', async () => {
    const { user, onSaved } = setup();
    await user.type(screen.getByRole('textbox', { name: /Company name/ }), 'Acme');
    const message = 'Another company already has that name';
    authFetch.mockResolvedValueOnce(reply({ error: message, details: [{ path: ['name'], message }] }, false, 409));
    await user.click(screen.getByRole('button', { name: 'Add company' }));
    expect(await screen.findAllByText(message)).toHaveLength(2);
    expect(screen.getByRole('textbox', { name: /Company name/ })).toHaveAttribute('aria-invalid', 'true');
    expect(onSaved).not.toHaveBeenCalled();
  });

  it('adds the company with every field, blank ones as null', async () => {
    const { user, onSaved } = setup();
    fireEvent.change(screen.getByRole('textbox', { name: /Company name/ }), { target: { value: 'Initech' } });
    fireEvent.change(screen.getAllByRole('textbox', { name: 'City' })[0], { target: { value: 'Austin' } });
    authFetch.mockResolvedValueOnce(reply({ ...ACME, name: 'Initech' }, true, 201));
    await user.click(screen.getByRole('button', { name: 'Add company' }));
    const body = JSON.parse(authFetch.mock.calls[0][1].body);
    expect(body).toMatchObject({ name: 'Initech', billing_city: 'Austin', shipping_city: null });
    expect(onSaved).toHaveBeenCalledWith({ ...ACME, name: 'Initech' });
  });

  it('starts an edit from the saved values and refuses a blank name', async () => {
    const { user } = setup(ACME);
    expect(screen.getByRole('dialog', { name: 'Edit company' })).toBeInTheDocument();
    const name = screen.getByRole('textbox', { name: /Company name/ });
    expect(name).toHaveValue('Acme Inc');
    fireEvent.change(name, { target: { value: '' } });
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(name).toHaveAccessibleDescription('Company name is required');
    expect(authFetch).not.toHaveBeenCalled();
  });

  it('cancels', async () => {
    const { user, onCancel } = setup(ACME);
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onCancel).toHaveBeenCalled();
  });
});
