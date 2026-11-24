// An admin adds a company. Its URL slug comes from the name (unique, never
// changed afterwards); a name another company has, whatever its case, is
// refused. Audited.

import { slugify, uniqueSlug } from '@/lib/forms/slug';
import { UNIQUE_VIOLATION, type CompanyStore } from './store';
import type { Company } from './types';
import type { CreateCompanyInput } from './validation';

export type CreateCompanyResult = { ok: true; company: Company } | { ok: false; reason: 'name_taken' };

export async function createCompany(
  { input, actorId }: { input: CreateCompanyInput; actorId: string },
  store: CompanyStore,
): Promise<CreateCompanyResult> {
  const slug = await uniqueSlug(slugify(input.name, 'company'), store.slugTaken);
  const write = await store.insert({ ...input, slug });
  if (!write.ok) {
    if (write.code === UNIQUE_VIOLATION) return { ok: false, reason: 'name_taken' };
    throw new Error(`Failed to create company: ${write.message}`);
  }

  await store.audit({ actorId, action: 'INSERT', companyId: write.company.id, old: null, new: { ...write.company } });
  return { ok: true, company: write.company };
}
