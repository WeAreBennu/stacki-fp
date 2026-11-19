import { describe, expect, it, vi } from 'vitest';
import { companyMembers } from '@/lib/companies/clients/companyMembers';

describe('companyMembers', () => {
  it('reads the company users through company_members()', async () => {
    const rpc = vi.fn(async () => ({ data: [{ id: 'u1' }], error: null }));
    expect(await companyMembers({ rpc } as never, 'c1')).toEqual([{ id: 'u1' }]);
    expect(rpc).toHaveBeenCalledWith('company_members', { target_company: 'c1' });
  });

  it('throws when the read fails', async () => {
    const rpc = vi.fn(async () => ({ data: null, error: { message: 'down' } }));
    await expect(companyMembers({ rpc } as never, 'c1')).rejects.toThrow('Failed to list the company users: down');
  });
});
