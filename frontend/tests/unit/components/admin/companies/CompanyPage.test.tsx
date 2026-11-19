// A company's page (#198): details, edit, deactivate and reactivate, delete.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const { authFetch } = vi.hoisted(() => ({ authFetch: vi.fn() }));
vi.mock('@/lib/db/authFetch', () => ({ authFetch }));
vi.mock('@/components/auth/RequireAuth', () => ({ RequireAuth: ({ children }: { children: React.ReactNode }) => children }));
// The Clients and Submissions sections load on their own (tested in clients/ and CompanySubmissions.test.tsx).
const { clientsProps } = vi.hoisted(() => ({ clientsProps: vi.fn() }));
vi.mock('@/components/admin/companies/clients/CompanyClients', () => ({
  CompanyClients: (props: { onCompanyChanged: (c: unknown, n: string) => void; onNotice: (n: string) => void; company: unknown }) => {
    clientsProps(props);
    return (
      <div>
        <button type="button" onClick={() => props.onNotice('Added someone')}>notice</button>
        <button type="button" onClick={() => props.onCompanyChanged(props.company, 'Main contact changed')}>contact</button>
      </div>
    );
  },
}));
vi.mock('@/components/admin/companies/CompanySubmissions', () => ({ CompanySubmissions: ({ slug }: { slug: string }) => <p>submissions of {slug}</p> }));

import { CompanyPage } from '@/components/admin/companies/CompanyPage';
import { ACME } from '../../../lib/companies/fakeStore';

const reply = (body: unknown, ok = true, status = ok ? 200 : 400) => ({ ok, status, json: async () => body });
const ui = () => userEvent.setup();

beforeEach(() => {
  vi.clearAllMocks();
  Object.defineProperty(window, 'location', { value: { href: '' }, writable: true });
});

describe('CompanyPage', () => {
  it('shows the company in labelled sections', () => {
    render(<CompanyPage company={{ ...ACME, notes: 'Net 30' }} />);
    expect(screen.getByRole('heading', { level: 1, name: 'Acme Inc' })).toBeInTheDocument();
    const details = screen.getByRole('region', { name: 'Details' });
    expect(within(details).getByText('Austin')).toBeInTheDocument();
    expect(within(details).getByText('Net 30')).toBeInTheDocument();
    expect(within(details).getAllByText('Not set')).toHaveLength(3);
    expect(screen.getByRole('region', { name: 'Status' })).toHaveTextContent('Active: offered when creating or editing a user.');
    expect(screen.getByRole('link', { name: 'All companies' })).toHaveAttribute('href', '/admin/companies');
  });

  it('edits the details, sending only the changes, and announces the save', async () => {
    const user = ui();
    render(<CompanyPage company={ACME} />);
    await user.click(screen.getByRole('button', { name: 'Edit details' }));
    const phone = screen.getByRole('textbox', { name: 'Main phone' });
    await user.type(phone, '555 0100');
    authFetch.mockResolvedValueOnce(reply({ ...ACME, main_phone: '555 0100' }));
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(await screen.findByRole('status')).toHaveTextContent('Saved Acme Inc');
    expect(authFetch).toHaveBeenCalledWith('/api/companies/c1', expect.objectContaining({ method: 'PATCH', body: '{"main_phone":"555 0100"}' }));
    expect(within(screen.getByRole('region', { name: 'Details' })).getByText('555 0100')).toBeInTheDocument();
  });

  it('closes the edit dialog without a request when nothing changed', async () => {
    const user = ui();
    render(<CompanyPage company={ACME} />);
    await user.click(screen.getByRole('button', { name: 'Edit details' }));
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(authFetch).not.toHaveBeenCalled();
  });

  it('deactivates and reactivates the company', async () => {
    const user = ui();
    render(<CompanyPage company={ACME} />);
    authFetch.mockResolvedValueOnce(reply({ ...ACME, is_active: false }));
    await user.click(screen.getByRole('button', { name: 'Deactivate company' }));
    expect(await screen.findByRole('status')).toHaveTextContent('Deactivated Acme Inc');
    expect(screen.getByText(/Deactivated: hidden from the company pickers/)).toBeInTheDocument();
    expect(screen.getByText('Admin · Company · Deactivated')).toBeInTheDocument();
    authFetch.mockResolvedValueOnce(reply(ACME));
    await user.click(screen.getByRole('button', { name: 'Reactivate company' }));
    expect(await screen.findByText('Reactivated Acme Inc')).toBeInTheDocument();
  });

  it('shows why a status change failed', async () => {
    const user = ui();
    render(<CompanyPage company={ACME} />);
    authFetch.mockResolvedValueOnce(reply({ error: 'Company not found' }, false, 404));
    await user.click(screen.getByRole('button', { name: 'Deactivate company' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Company not found');
  });

  it('deletes an unused company after confirming, then goes back to the list', async () => {
    const user = ui();
    render(<CompanyPage company={ACME} />);
    await user.click(screen.getByRole('button', { name: 'Delete company' }));
    const dialog = screen.getByRole('dialog', { name: 'Delete this company?' });
    authFetch.mockResolvedValueOnce(reply(null, true, 204));
    await user.click(within(dialog).getByRole('button', { name: 'Delete company' }));
    expect(authFetch).toHaveBeenCalledWith('/api/companies/c1', { method: 'DELETE' });
    await vi.waitFor(() => expect(window.location.href).toBe('/admin/companies'));
  });

  it('explains a refused delete next to the Deactivate button', async () => {
    const user = ui();
    render(<CompanyPage company={ACME} />);
    await user.click(screen.getByRole('button', { name: 'Delete company' }));
    const message = 'This company has 1 user and 0 submissions, so it cannot be deleted. Deactivate it instead.';
    authFetch.mockResolvedValueOnce(reply({ error: message }, false, 409));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Delete company' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(message);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(window.location.href).toBe('');
  });

  it('cancels the delete', async () => {
    const user = ui();
    render(<CompanyPage company={ACME} />);
    await user.click(screen.getByRole('button', { name: 'Delete company' }));
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('has Clients and Submissions sections that announce their changes (#199)', async () => {
    const user = ui();
    render(<CompanyPage company={ACME} mode="email_link" />);
    expect(clientsProps).toHaveBeenCalledWith(expect.objectContaining({ mode: 'email_link', company: ACME }));
    expect(screen.getByRole('region', { name: 'Submissions' })).toHaveTextContent('submissions of acme-inc');
    const clients = screen.getByRole('region', { name: 'Clients' });
    await user.click(within(clients).getByRole('button', { name: 'notice' }));
    expect(screen.getByRole('status')).toHaveTextContent('Added someone');
    await user.click(within(clients).getByRole('button', { name: 'contact' }));
    expect(screen.getByRole('status')).toHaveTextContent('Main contact changed');
  });

  it('defaults to the password sign-in mode', () => {
    render(<CompanyPage company={ACME} />);
    expect(clientsProps).toHaveBeenCalledWith(expect.objectContaining({ mode: 'password' }));
  });
});
