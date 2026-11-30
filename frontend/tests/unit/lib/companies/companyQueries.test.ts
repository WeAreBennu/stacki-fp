import { beforeEach, describe, expect, it, vi } from 'vitest';
import { activeCompanyOptions, companyAssignable, companyBySlug, companyMainContact, listCompanies, userCompany } from '@/lib/companies/companyQueries';
import { builder, failed, ok } from './supabaseBuilder';

const from = vi.fn();
const supabase = { from } as never;

beforeEach(() => vi.clearAllMocks());

describe('company queries', () => {
  it('lists every company by name', async () => {
    const read = builder(ok([{ id: 'c1' }]));
    from.mockReturnValue(read);
    expect(await listCompanies(supabase)).toEqual([{ id: 'c1' }]);
    expect(read.order).toHaveBeenCalledWith('name');
    from.mockReturnValue(builder(failed('down')));
    await expect(listCompanies(supabase)).rejects.toThrow('Failed to list companies: down');
  });

  it('offers only active companies to pickers', async () => {
    const read = builder(ok([{ id: 'c1', name: 'Acme', is_active: true }]));
    from.mockReturnValue(read);
    expect(await activeCompanyOptions(supabase)).toHaveLength(1);
    expect(read.eq).toHaveBeenCalledWith('is_active', true);
    from.mockReturnValue(builder(failed('down')));
    await expect(activeCompanyOptions(supabase)).rejects.toThrow('Failed to list companies: down');
  });

  it('finds a company by slug', async () => {
    from.mockReturnValue(builder(ok({ id: 'c1' })));
    expect(await companyBySlug(supabase, 'acme')).toEqual({ id: 'c1' });
    from.mockReturnValue(builder(failed('down')));
    await expect(companyBySlug(supabase, 'acme')).rejects.toThrow('Failed to get company: down');
  });

  it('reads the company of a user, or null', async () => {
    const read = builder(ok({ company: { id: 'c1' } }));
    from.mockReturnValue(read);
    expect(await userCompany(supabase, 'u1')).toEqual({ id: 'c1' });
    // Names the FK explicitly: companies.main_contact_id also references
    // profiles (#199), so profiles<->companies has two relationships.
    expect(read.select).toHaveBeenCalledWith('company:companies!profiles_company_id_fkey(*)');
    from.mockReturnValue(builder(ok({ company: null })));
    expect(await userCompany(supabase, 'u1')).toBeNull();
    from.mockReturnValue(builder(ok(null)));
    expect(await userCompany(supabase, 'u1')).toBeNull();
    from.mockReturnValue(builder(failed('down')));
    await expect(userCompany(supabase, 'u1')).rejects.toThrow('Failed to get the user company: down');
  });

  it('tells whether a company can take users: it exists and is active', async () => {
    from.mockReturnValue(builder(ok({ id: 'c1' })));
    expect(await companyAssignable(supabase, 'c1')).toBe(true);
    from.mockReturnValue(builder(ok(null)));
    expect(await companyAssignable(supabase, 'c1')).toBe(false);
    from.mockReturnValue(builder(failed('down')));
    await expect(companyAssignable(supabase, 'c1')).rejects.toThrow('Failed to check company: down');
  });

  it('reads the main contact of a company, or nothing without one (#199)', async () => {
    const read = builder(ok({ id: 'u2' }));
    from.mockReturnValue(read);
    expect(await companyMainContact(supabase, { main_contact_id: 'u2' })).toEqual({ id: 'u2' });
    expect(read.eq).toHaveBeenCalledWith('id', 'u2');
    expect(await companyMainContact(supabase, { main_contact_id: null })).toBeNull();
    expect(await companyMainContact(supabase, null)).toBeNull();
    expect(from).toHaveBeenCalledTimes(1);
    from.mockReturnValue(builder(failed('down')));
    await expect(companyMainContact(supabase, { main_contact_id: 'u2' })).rejects.toThrow('Failed to get the main contact: down');
  });
});
