import { describe, expect, it, vi } from 'vitest';
import { companyRefusal } from '@/lib/users/companyRule';

const C1 = '3f1f8e8e-1a2b-4c3d-9e8f-0a1b2c3d4e5f';
const client = { role: 'client' as const, company_id: C1 };
const staff = { role: 'admin' as const, company_id: null };
const active = vi.fn(async () => true);

describe('companyRefusal', () => {
  it('lets every change through that touches neither company nor role', async () => {
    expect(await companyRefusal({ role: 'client', company_id: null }, { first_name: 'Ada' }, active)).toBeNull();
  });

  it('keeps a client with a company', async () => {
    expect(await companyRefusal(client, { company_id: null }, active)).toBe('company_required');
    expect(await companyRefusal(staff, { role: 'client' }, active)).toBe('company_required');
    expect(await companyRefusal(staff, { role: 'client', company_id: C1 }, active)).toBeNull();
    expect(await companyRefusal(client, { role: 'developer', company_id: null }, active)).toBeNull();
  });

  it('accepts only an active company', async () => {
    const inactive = vi.fn(async () => false);
    expect(await companyRefusal(staff, { company_id: C1 }, inactive)).toBe('company_inactive');
    expect(inactive).toHaveBeenCalledWith(C1);
    expect(await companyRefusal(staff, { company_id: C1 }, active)).toBeNull();
  });

  it('does not check the company again when only the role changes', async () => {
    const check = vi.fn(async () => false);
    expect(await companyRefusal(client, { role: 'client' }, check)).toBeNull();
    expect(check).not.toHaveBeenCalled();
  });
});
