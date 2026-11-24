// The Clients section of a company's page (#199): list, main contact, and
// the add, link, move and remove dialogs.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const { authFetch } = vi.hoisted(() => ({ authFetch: vi.fn() }));
vi.mock('@/lib/db/authFetch', () => ({ authFetch }));

import { CompanyClients } from '@/components/admin/companies/clients/CompanyClients';
import { ACME } from '../../../../lib/companies/fakeStore';
import { CLIENT } from '../../../../lib/companies/clients/membershipDeps';

const ADA = { id: 'u1', email: 'ada@acme.example', first_name: 'Ada', last_name: 'Lovelace', role: 'client', is_active: true, last_sign_in_at: '2026-11-02T12:00:00Z' };
const BOB = { id: 'u2', email: 'bob@acme.example', first_name: null, last_name: null, role: 'client', is_active: false, last_sign_in_at: null };

type Reply = { ok: boolean; status: number; json: () => Promise<unknown> };
const reply = (body: unknown, ok = true, status = ok ? 200 : 400): Reply => ({ ok, status, json: async () => body });
// Answers by "METHOD url"; anything else is a 500.
function route(table: Record<string, Reply | (() => Reply)>) {
  authFetch.mockImplementation(async (url: string, init?: RequestInit) => {
    const hit = table[`${init?.method ?? 'GET'} ${url}`];
    return typeof hit === 'function' ? hit() : (hit ?? reply({ error: 'unexpected' }, false, 500));
  });
}

const props = () => ({ company: { ...ACME, main_contact_id: 'u1' }, mode: 'password' as const, onCompanyChanged: vi.fn(), onNotice: vi.fn() });
const ui = () => userEvent.setup();

beforeEach(() => {
  vi.clearAllMocks();
  route({ 'GET /api/companies/c1/clients': reply([ADA, BOB]) });
});

describe('CompanyClients', () => {
  it('lists the users with status, last sign-in and the main contact', async () => {
    render(<CompanyClients {...props()} />);
    expect(screen.getByText('Loading clients...')).toBeInTheDocument();
    const table = await screen.findByRole('table', { name: 'Clients of this company' });
    const [ada, bob] = within(table).getAllByRole('row').slice(1);
    expect(ada).toHaveTextContent('Ada Lovelace');
    expect(ada).toHaveTextContent('Main contact');
    expect(ada).toHaveTextContent('2026-11-02');
    expect(ada).toHaveTextContent('Active');
    expect(bob).toHaveTextContent('bob@acme.example');
    expect(bob).toHaveTextContent('Never');
    expect(bob).toHaveTextContent('Deactivated');
    expect(within(bob).queryByRole('button', { name: /Make main contact/ })).not.toBeInTheDocument();
  });

  it('says when there are no clients, and offers a retry after a failed load', async () => {
    let calls = 0;
    route({ 'GET /api/companies/c1/clients': () => (++calls === 1 ? reply({ error: 'db down' }, false, 500) : reply([])) });
    render(<CompanyClients {...props()} />);
    expect(await screen.findByText('db down')).toBeInTheDocument();
    await ui().click(screen.getByRole('button', { name: /retry/i }));
    expect(await screen.findByText('No clients yet. Add one, or link an existing client.')).toBeInTheDocument();
  });

  it('makes a client the main contact, and clears it', async () => {
    const user = ui();
    const p = { ...props(), company: { ...ACME, main_contact_id: null } };
    route({
      'GET /api/companies/c1/clients': reply([ADA]),
      'PATCH /api/companies/c1': reply({ ...ACME, main_contact_id: 'u1' }),
    });
    const { rerender } = render(<CompanyClients {...p} />);
    await user.click(await screen.findByRole('button', { name: 'Make main contact: Ada Lovelace' }));
    expect(authFetch).toHaveBeenCalledWith('/api/companies/c1', expect.objectContaining({ method: 'PATCH', body: '{"main_contact_id":"u1"}' }));
    expect(p.onCompanyChanged).toHaveBeenCalledWith({ ...ACME, main_contact_id: 'u1' }, 'Ada Lovelace is now the main contact');
    rerender(<CompanyClients {...p} company={{ ...ACME, main_contact_id: 'u1' }} />);
    await user.click(screen.getByRole('button', { name: 'Clear main contact: Ada Lovelace' }));
    expect(p.onCompanyChanged).toHaveBeenLastCalledWith({ ...ACME, main_contact_id: 'u1' }, 'The company has no main contact now');
  });

  it('shows why the main contact could not be set', async () => {
    route({
      'GET /api/companies/c1/clients': reply([BOB, { ...ADA, id: 'u3' }]),
      'PATCH /api/companies/c1': reply({ error: 'The main contact must be one of the company users' }, false, 400),
    });
    render(<CompanyClients {...props()} />);
    await ui().click(await screen.findByRole('button', { name: 'Make main contact: Ada Lovelace' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('The main contact must be one of the company users');
  });

  it('adds a new client with a temporary password', async () => {
    const user = ui();
    const p = props();
    route({ 'GET /api/companies/c1/clients': reply([]), 'POST /api/users': reply(CLIENT, true, 201) });
    render(<CompanyClients {...p} />);
    await user.click(screen.getByRole('button', { name: 'Add client' }));
    const dialog = screen.getByRole('dialog', { name: 'Add client' });
    expect(dialog).toHaveTextContent('A new client account in Acme Inc.');
    await user.type(within(dialog).getByLabelText('Email'), 'new@acme.example');
    await user.type(within(dialog).getByLabelText('Temporary password'), 'Secret-Pass-123');
    await user.click(within(dialog).getByRole('button', { name: 'Add client' }));
    expect(authFetch).toHaveBeenCalledWith('/api/users', expect.objectContaining({
      body: JSON.stringify({ email: 'new@acme.example', role: 'client', company_id: 'c1', password: 'Secret-Pass-123' }),
    }));
    expect(p.onNotice).toHaveBeenCalledWith('Added new@acme.example');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(authFetch.mock.calls.filter(([url]) => url === '/api/companies/c1/clients')).toHaveLength(2);
  });

  it('adds a client by invite email, and shows a refusal in the dialog', async () => {
    const user = ui();
    const p = { ...props(), mode: 'email_link' as const };
    let calls = 0;
    route({
      'GET /api/companies/c1/clients': reply([]),
      'POST /api/users': () => (++calls === 1 ? reply({ error: 'Validation failed', details: [{ path: ['email'], message: 'Invalid email format' }] }, false) : reply(CLIENT, true, 201)),
    });
    render(<CompanyClients {...p} />);
    await user.click(screen.getByRole('button', { name: 'Add client' }));
    const dialog = screen.getByRole('dialog', { name: 'Add client' });
    expect(within(dialog).queryByLabelText('Temporary password')).not.toBeInTheDocument();
    await user.type(within(dialog).getByLabelText('Email'), 'new@acme.example');
    await user.click(within(dialog).getByRole('button', { name: 'Add client' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Validation failed');
    await user.click(within(dialog).getByRole('button', { name: 'Add client' }));
    expect(p.onNotice).toHaveBeenCalledWith('Added new@acme.example. An invite email is on its way.');
  });

  it('cancels a dialog', async () => {
    const user = ui();
    render(<CompanyClients {...props()} />);
    await user.click(screen.getByRole('button', { name: 'Add client' }));
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('closes a dialog on Escape, but not while it is working', async () => {
    const user = ui();
    let finish!: (value: Reply) => void;
    authFetch.mockImplementation(async (_url: string, init?: RequestInit) =>
      init?.method === 'POST' ? new Promise((resolve) => (finish = resolve)) : reply([]),
    );
    render(<CompanyClients {...props()} />);
    await user.click(screen.getByRole('button', { name: 'Add client' }));
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Add client' }));
    await user.type(screen.getByLabelText('Email'), 'a@acme.example');
    await user.type(screen.getByLabelText('Temporary password'), 'Secret-Pass-123');
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Add client' }));
    expect(screen.getByRole('button', { name: 'Adding...' })).toBeDisabled();
    await user.keyboard('{Escape}');
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    finish(reply(CLIENT, true, 201));
    await vi.waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });
});
