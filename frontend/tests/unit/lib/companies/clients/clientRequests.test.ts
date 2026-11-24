// The Clients section's requests (#199).
import { describe, expect, it, vi } from 'vitest';
import {
  createClientRequest,
  deactivateClientRequest,
  linkClientRequest,
  listMembersRequest,
  listUsersRequest,
  setMainContactRequest,
  unlinkClientRequest,
  unlinkedClients,
} from '@/lib/companies/clients/clientRequests';
import { lastSignIn, memberName, memberStatus } from '@/lib/companies/clients/memberLabels';
import { CLIENT } from './membershipDeps';

const fetcher = () => vi.fn(async () => ({ ok: true, status: 200, json: async () => ({ ok: 1 }) }));

describe('clientRequests', () => {
  it('reads the members and the users', async () => {
    const f = fetcher();
    expect(await listMembersRequest(f, 'c1')).toEqual({ ok: true, data: { ok: 1 } });
    expect(f).toHaveBeenCalledWith('/api/companies/c1/clients', { method: 'GET' });
    await listUsersRequest(f);
    expect(f).toHaveBeenLastCalledWith('/api/users', { method: 'GET' });
  });

  it('creates a client in the company, with a password only in password mode', async () => {
    const f = fetcher();
    await createClientRequest(f, 'c1', { email: ' ada@x.io ', password: 'Secret-Pass-123' }, 'password');
    expect(f).toHaveBeenLastCalledWith('/api/users', expect.objectContaining({
      method: 'POST',
      body: JSON.stringify({ email: 'ada@x.io', role: 'client', company_id: 'c1', password: 'Secret-Pass-123' }),
    }));
    await createClientRequest(f, 'c1', { email: 'ada@x.io', password: 'ignored' }, 'email_link');
    expect(f).toHaveBeenLastCalledWith('/api/users', expect.objectContaining({
      body: JSON.stringify({ email: 'ada@x.io', role: 'client', company_id: 'c1' }),
    }));
  });

  it('links, removes, deactivates and sets the main contact', async () => {
    const f = fetcher();
    await linkClientRequest(f, 'c1', 'u1');
    expect(f).toHaveBeenLastCalledWith('/api/companies/c1/clients/u1', { method: 'PUT' });
    await unlinkClientRequest(f, 'c1', 'u1');
    expect(f).toHaveBeenLastCalledWith('/api/companies/c1/clients/u1', { method: 'DELETE' });
    await deactivateClientRequest(f, 'u1');
    expect(f).toHaveBeenLastCalledWith('/api/users/u1/deactivate', { method: 'POST' });
    await setMainContactRequest(f, 'c1', null);
    expect(f).toHaveBeenLastCalledWith('/api/companies/c1', expect.objectContaining({ method: 'PATCH', body: '{"main_contact_id":null}' }));
  });

  it('keeps only clients without a company for linking', () => {
    const free = { ...CLIENT, id: 'u2', company_id: null };
    expect(unlinkedClients([CLIENT, free, { ...free, id: 'a1', role: 'admin' }])).toEqual([free]);
  });
});

describe('memberLabels', () => {
  it('names a member, or falls back to the email', () => {
    expect(memberName({ email: 'a@x.io', first_name: 'Ada', last_name: 'Lovelace' })).toBe('Ada Lovelace');
    expect(memberName({ email: 'a@x.io', first_name: null, last_name: null })).toBe('a@x.io');
  });

  it('reads the last sign-in and the status', () => {
    expect(lastSignIn(null)).toBe('Never');
    expect(lastSignIn('2026-11-02T12:00:00Z')).toBe('2026-11-02');
    expect(memberStatus({ is_active: true })).toBe('Active');
    expect(memberStatus({ is_active: false })).toBe('Deactivated');
  });
});
