// companyGuard (#199): a client without a company cannot work on a build sheet.
import { describe, expect, it, vi } from 'vitest';

const { userCompany } = vi.hoisted(() => ({ userCompany: vi.fn() }));
vi.mock('@/lib/companies/companyQueries', () => ({ userCompany }));

import { companyRefusal, lacksCompany, NO_COMPANY_MESSAGE, noCompanyResponse } from '@/lib/flows/companyGuard';

const supabase = { service: true } as never;

describe('companyGuard', () => {
  it('only a client without a company lacks one', () => {
    expect(lacksCompany('client', null)).toBe(true);
    expect(lacksCompany('client', { id: 'c1' } as never)).toBe(false);
    expect(lacksCompany('admin', null)).toBe(false);
  });

  it('answers 403 with the message to contact QP', async () => {
    const response = noCompanyResponse();
    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: NO_COMPANY_MESSAGE, reason: 'no_company' });
  });

  it('refuses a client whose company is gone, and lets the rest through', async () => {
    userCompany.mockResolvedValueOnce(null);
    expect((await companyRefusal(supabase, { id: 'u1', role: 'client' }))?.status).toBe(403);
    expect(userCompany).toHaveBeenCalledWith(supabase, 'u1');
    userCompany.mockResolvedValueOnce({ id: 'c1' });
    expect(await companyRefusal(supabase, { id: 'u1', role: 'client' })).toBeNull();
    expect(await companyRefusal(supabase, { id: 'a1', role: 'admin' })).toBeNull();
    expect(userCompany).toHaveBeenCalledTimes(2);
  });
});
