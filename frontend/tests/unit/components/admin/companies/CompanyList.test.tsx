// Companies list (#198): load, search, add.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const { authFetch } = vi.hoisted(() => ({ authFetch: vi.fn() }));
vi.mock('@/lib/db/authFetch', () => ({ authFetch }));
vi.mock('@/components/auth/RequireAuth', () => ({ RequireAuth: ({ children }: { children: React.ReactNode }) => children }));

import { CompaniesPage } from '@/components/admin/companies/CompaniesPage';
import { ACME } from '../../../lib/companies/fakeStore';

const GLOBEX = { ...ACME, id: 'c2', name: 'Globex', slug: 'globex', billing_city: null, contact_email: 'buyer@globex.example', main_phone: '555', is_active: false };
const reply = (body: unknown, ok = true, status = ok ? 200 : 400) => ({ ok, status, json: async () => body });

beforeEach(() => vi.clearAllMocks());

describe('CompanyList', () => {
  it('lists every company with a link to its page, and counts the active ones', async () => {
    authFetch.mockResolvedValueOnce(reply([ACME, GLOBEX]));
    render(<CompaniesPage />);
    expect(screen.getByText('Loading companies...')).toBeInTheDocument();
    expect(await screen.findByRole('link', { name: 'Acme Inc' })).toHaveAttribute('href', '/admin/companies/acme-inc');
    expect(screen.getByText('2 companies · 1 active')).toBeInTheDocument();
    const globex = screen.getByRole('row', { name: /Globex/ });
    expect(within(globex).getByText('Deactivated')).toBeInTheDocument();
    expect(within(globex).getByText('buyer@globex.example')).toBeInTheDocument();
    expect(within(screen.getByRole('row', { name: /Acme/ })).getByText('Austin')).toBeInTheDocument();
  });

  it('filters by the search, and says when nothing matches', async () => {
    authFetch.mockResolvedValueOnce(reply([ACME, GLOBEX]));
    render(<CompaniesPage />);
    const search = await screen.findByRole('searchbox', { name: 'Search companies' });
    await userEvent.type(search, 'glob');
    expect(screen.queryByRole('link', { name: 'Acme Inc' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Globex' })).toBeInTheDocument();
    await userEvent.type(search, 'zzz');
    expect(screen.getByText('No company matches your search.')).toBeInTheDocument();
  });

  it('says when there are no companies yet', async () => {
    authFetch.mockResolvedValueOnce(reply([]));
    render(<CompaniesPage />);
    expect(await screen.findByText('No companies yet.')).toBeInTheDocument();
  });

  it('shows why the list could not be loaded', async () => {
    authFetch.mockResolvedValueOnce(reply({ error: 'Forbidden' }, false, 403));
    render(<CompaniesPage />);
    expect(await screen.findByRole('alert')).toHaveTextContent('Forbidden');
  });

  it('adds a company, announces it and reloads the list', async () => {
    authFetch.mockResolvedValueOnce(reply([]));
    render(<CompaniesPage />);
    await userEvent.click(await screen.findByRole('button', { name: 'Add company' }));
    const dialog = screen.getByRole('dialog', { name: 'Add company' });
    await userEvent.type(within(dialog).getByRole('textbox', { name: /Company name/ }), 'Initech');
    authFetch.mockResolvedValueOnce(reply({ ...ACME, name: 'Initech' }, true, 201)).mockResolvedValueOnce(reply([ACME]));
    await userEvent.click(within(dialog).getByRole('button', { name: 'Add company' }));
    expect(await screen.findByRole('status')).toHaveTextContent('Added Initech');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(authFetch).toHaveBeenCalledTimes(3);
  });

  it('closes the add dialog on Cancel', async () => {
    authFetch.mockResolvedValueOnce(reply([]));
    render(<CompaniesPage />);
    await userEvent.click(await screen.findByRole('button', { name: 'Add company' }));
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
