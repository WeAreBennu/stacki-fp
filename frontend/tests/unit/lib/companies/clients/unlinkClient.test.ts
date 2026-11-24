// unlinkClient (#199): remove a client from a company, keeping the account.
import { describe, expect, it, vi } from 'vitest';
import { unlinkClient } from '@/lib/companies/clients/unlinkClient';
import { CLIENT, membershipDeps } from './membershipDeps';

const run = (deps: ReturnType<typeof membershipDeps>, companyId = 'c1') =>
  unlinkClient({ companyId, userId: 'u1', actorId: 'a1' }, deps);

describe('unlinkClient', () => {
  it('clears the company and audits it', async () => {
    const deps = membershipDeps();
    expect(await run(deps)).toEqual({ ok: true, user: { ...CLIENT, company_id: null } });
    expect(deps.updateProfile).toHaveBeenCalledWith('u1', { company_id: null });
    expect(deps.audit).toHaveBeenCalledWith({ actorId: 'a1', userId: 'u1', old: { company_id: 'c1' }, new: { company_id: null } });
    expect(deps.auditMainContactCleared).not.toHaveBeenCalled();
  });

  it('audits the cleared main contact when the client was it', async () => {
    const deps = membershipDeps(CLIENT, { mainContactCompany: vi.fn(async () => 'c1') });
    await run(deps);
    expect(deps.auditMainContactCleared).toHaveBeenCalledWith({ actorId: 'a1', userId: 'u1', companyId: 'c1' });
  });

  it('refuses a user who is not in the company, or not there at all', async () => {
    expect(await run(membershipDeps(), 'c2')).toEqual({ ok: false, reason: 'not_member' });
    expect(await run(membershipDeps(null))).toEqual({ ok: false, reason: 'not_member' });
  });

  it('throws when the write fails', async () => {
    const deps = membershipDeps(CLIENT, { updateProfile: vi.fn(async () => ({ ok: false as const, code: 'XX', message: 'down' })) });
    await expect(run(deps)).rejects.toThrow('Failed to remove the client from the company: down');
    expect(deps.audit).not.toHaveBeenCalled();
  });
});
