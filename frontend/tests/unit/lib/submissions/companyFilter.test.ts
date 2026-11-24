import { describe, expect, it, vi } from 'vitest';
import { companyFilterOf, noCompanyList } from '@/lib/submissions/companyFilter';
import { builder, failed, ok } from '../companies/supabaseBuilder';

describe('companyFilter (#199)', () => {
  it('finds the company a slug names, or null', async () => {
    const read = builder(ok({ id: 'c1', name: 'Acme', slug: 'acme' }));
    const from = vi.fn(() => read);
    expect(await companyFilterOf({ from } as never, 'acme')).toEqual({ id: 'c1', name: 'Acme', slug: 'acme' });
    expect(from).toHaveBeenCalledWith('companies');
    expect(read.eq).toHaveBeenCalledWith('slug', 'acme');
    expect(await companyFilterOf({ from: () => builder(ok(null)) } as never, 'nope')).toBeNull();
    await expect(companyFilterOf({ from: () => builder(failed('down')) } as never, 'acme')).rejects.toThrow('Failed to get company: down');
  });

  it('answers an empty list for an unknown company', () => {
    expect(noCompanyList(2, 5)).toEqual({ submissions: [], total: 0, page: 2, limit: 5, totalPages: 0, company: null });
  });
});
