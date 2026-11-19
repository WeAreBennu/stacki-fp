// Linking, moving and removing a company's clients (#199).
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const { authFetch } = vi.hoisted(() => ({ authFetch: vi.fn() }));
vi.mock('@/lib/db/authFetch', () => ({ authFetch }));

import { CompanyClients } from '@/components/admin/companies/clients/CompanyClients';
import { ACME } from '../../../../lib/companies/fakeStore';
import { CLIENT } from '../../../../lib/companies/clients/membershipDeps';

const ADA = { id: 'u1', email: 'ada@acme.example', first_name: 'Ada', last_name: 'Lovelace', role: 'client', is_active: true, last_sign_in_at: null };
const BOB = { ...ADA, id: 'u2', email: 'bob@acme.example', first_name: 'Bob', last_name: null };
const FREE = { ...CLIENT, id: 'u9', email: 'free@x.io', first_name: 'Free', company_id: null };
const COMPANIES = [{ id: 'c1', name: 'Acme Inc', is_active: true }, { id: 'c2', name: 'Globex', is_active: true }];

type Reply = { ok: boolean; status: number; json: () => Promise<unknown> };
const reply = (body: unknown, ok = true, status = ok ? 200 : 400): Reply => ({ ok, status, json: async () => body });
function route(table: Record<string, Reply>) {
  authFetch.mockImplementation(async (url: string, init?: RequestInit) => table[`${init?.method ?? 'GET'} ${url}`] ?? reply({ error: 'unexpected' }, false, 500));
}

const props = () => ({ company: { ...ACME, main_contact_id: 'u1' }, mode: 'password' as const, onCompanyChanged: vi.fn(), onNotice: vi.fn() });
const ui = () => userEvent.setup();
const base = {
  'GET /api/companies/c1/clients': reply([ADA, BOB]),
  'GET /api/users': reply([CLIENT, FREE, { ...FREE, id: 'u8', first_name: 'Old', is_active: false }]),
  'GET /api/companies?active=true': reply(COMPANIES),
};

beforeEach(() => {
  vi.clearAllMocks();
  route(base);
});

describe('Link existing client', () => {
  it('links a client without a company', async () => {
    const user = ui();
    const p = props();
    route({ ...base, 'PUT /api/companies/c1/clients/u9': reply(FREE) });
    render(<CompanyClients {...p} />);
    await user.click(screen.getByRole('button', { name: 'Link existing client' }));
    const dialog = screen.getByRole('dialog', { name: 'Link existing client' });
    const select = within(dialog).getByRole('combobox', { name: 'Client' });
    expect(await within(select).findByRole('option', { name: 'Free (free@x.io)' })).toBeInTheDocument();
    expect(within(select).getByRole('option', { name: 'Old (free@x.io, deactivated)' })).toBeInTheDocument();
    expect(within(select).queryByRole('option', { name: /ada@example/ })).not.toBeInTheDocument();
    await user.selectOptions(select, 'u9');
    await user.click(within(dialog).getByRole('button', { name: 'Link client' }));
    expect(p.onNotice).toHaveBeenCalledWith('Linked Free');
  });

  it('says when every client has a company, or why the users did not load', async () => {
    const user = ui();
    route({ ...base, 'GET /api/users': reply([CLIENT]) });
    const { unmount } = render(<CompanyClients {...props()} />);
    await user.click(screen.getByRole('button', { name: 'Link existing client' }));
    expect(await screen.findByText('Every client already belongs to a company.')).toBeInTheDocument();
    unmount();
    route({ ...base, 'GET /api/users': reply({ error: 'Forbidden' }, false, 403) });
    render(<CompanyClients {...props()} />);
    await user.click(screen.getByRole('button', { name: 'Link existing client' }));
    expect(await screen.findByText('Forbidden')).toBeInTheDocument();
  });
});

describe('Move', () => {
  it('moves the main contact to another company and clears the main contact here', async () => {
    const user = ui();
    const p = props();
    route({ ...base, 'PUT /api/companies/c2/clients/u1': reply(CLIENT) });
    render(<CompanyClients {...p} />);
    await user.click(await screen.findByRole('button', { name: 'Move: Ada Lovelace' }));
    const dialog = screen.getByRole('dialog', { name: 'Move Ada Lovelace' });
    const picker = within(dialog).getByRole('combobox', { name: /Company/ });
    await within(picker).findByRole('option', { name: 'Globex' });
    expect(within(picker).queryByRole('option', { name: 'Acme Inc' })).not.toBeInTheDocument();
    await user.selectOptions(picker, 'c2');
    await user.click(within(dialog).getByRole('button', { name: 'Move client' }));
    expect(p.onCompanyChanged).toHaveBeenCalledWith({ ...ACME, main_contact_id: null }, 'Moved Ada Lovelace to Globex');
    expect(p.onNotice).not.toHaveBeenCalled();
  });

  it('moves another client and only announces it', async () => {
    const user = ui();
    const p = props();
    route({ ...base, 'PUT /api/companies/c2/clients/u2': reply(CLIENT) });
    render(<CompanyClients {...p} />);
    await user.click(await screen.findByRole('button', { name: 'Move: Bob' }));
    const dialog = screen.getByRole('dialog', { name: 'Move Bob' });
    await within(dialog).findByRole('option', { name: 'Globex' });
    await user.selectOptions(within(dialog).getByRole('combobox', { name: /Company/ }), 'c2');
    await user.click(within(dialog).getByRole('button', { name: 'Move client' }));
    expect(p.onNotice).toHaveBeenCalledWith('Moved Bob to Globex');
    expect(p.onCompanyChanged).not.toHaveBeenCalled();
  });
});

describe('Remove', () => {
  it('removes a client from the company', async () => {
    const user = ui();
    const p = props();
    route({ ...base, 'DELETE /api/companies/c1/clients/u2': reply(CLIENT) });
    render(<CompanyClients {...p} />);
    await user.click(await screen.findByRole('button', { name: 'Remove: Bob' }));
    const dialog = screen.getByRole('dialog', { name: 'Remove Bob?' });
    expect(dialog).toHaveTextContent('they cannot start a build sheet until they are linked to a company again');
    await user.click(within(dialog).getByRole('button', { name: 'Remove from company' }));
    expect(p.onNotice).toHaveBeenCalledWith('Removed Bob from the company');
  });

  it('deactivates the account instead, keeping the main contact', async () => {
    const user = ui();
    const p = props();
    route({ ...base, 'POST /api/users/u1/deactivate': reply(CLIENT) });
    render(<CompanyClients {...p} />);
    await user.click(await screen.findByRole('button', { name: 'Remove: Ada Lovelace' }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Deactivate account' }));
    expect(p.onNotice).toHaveBeenCalledWith('Deactivated Ada Lovelace');
    expect(p.onCompanyChanged).not.toHaveBeenCalled();
  });

  it('offers no Deactivate for a deactivated client', async () => {
    route({ ...base, 'GET /api/companies/c1/clients': reply([{ ...BOB, is_active: false }]) });
    render(<CompanyClients {...props()} />);
    await ui().click(await screen.findByRole('button', { name: 'Remove: Bob' }));
    expect(within(screen.getByRole('dialog')).queryByRole('button', { name: 'Deactivate account' })).not.toBeInTheDocument();
  });
});
