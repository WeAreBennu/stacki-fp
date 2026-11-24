// assignClient (#199): link a client with no company, or move one from
// another company, through the audited user edit.
import { describe, expect, it, vi } from 'vitest';
import { assignClient } from '@/lib/companies/clients/assignClient';
import { CLIENT, membershipDeps } from './membershipDeps';

const C2 = '3f1f8e8e-1a2b-4c3d-9e8f-0a1b2c3d4e5f';
const run = (deps: ReturnType<typeof membershipDeps>) => assignClient({ companyId: C2, userId: 'u1', actorId: 'a1' }, deps);

describe('assignClient', () => {
  it('links a client without a company and audits the change', async () => {
    const deps = membershipDeps({ ...CLIENT, company_id: null });
    expect(await run(deps)).toEqual({ ok: true, user: { ...CLIENT, company_id: C2 } });
    expect(deps.updateProfile).toHaveBeenCalledWith('u1', { company_id: C2 });
    expect(deps.audit).toHaveBeenCalledWith({ actorId: 'a1', userId: 'u1', old: { company_id: null }, new: { company_id: C2 } });
  });

  it('moves a client from another company, clearing and auditing their main contact role', async () => {
    const deps = membershipDeps(CLIENT, { mainContactCompany: vi.fn(async () => 'c1') });
    expect((await run(deps)).ok).toBe(true);
    expect(deps.audit).toHaveBeenCalledWith({ actorId: 'a1', userId: 'u1', old: { company_id: 'c1' }, new: { company_id: C2 } });
    expect(deps.auditMainContactCleared).toHaveBeenCalledWith({ actorId: 'a1', userId: 'u1', companyId: 'c1' });
  });

  it('refuses an unknown user, a staff account and an inactive company', async () => {
    expect(await run(membershipDeps(null))).toEqual({ ok: false, reason: 'not_found' });
    expect(await run(membershipDeps({ ...CLIENT, role: 'admin' }))).toEqual({ ok: false, reason: 'not_client' });
    const inactive = membershipDeps(CLIENT, { companyAssignable: vi.fn(async () => false) });
    expect(await run(inactive)).toEqual({ ok: false, reason: 'company_inactive' });
    expect(inactive.updateProfile).not.toHaveBeenCalled();
  });
});
