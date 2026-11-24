// An admin changes a company's details or status. Only the fields that
// differ are written, and the change is audited with old and new values.
// The slug stays as it was, so links keep working after a rename. A new
// main contact (#199) must be one of the company's users.

import { UNIQUE_VIOLATION, type CompanyStore } from './store';
import type { Company } from './types';
import type { UpdateCompanyInput } from './validation';

export type EditCompanyResult = { ok: true; company: Company } | { ok: false; reason: 'not_found' | 'name_taken' | 'not_member' };

type Fields = Partial<Record<keyof UpdateCompanyInput, unknown>>;

export function companyChanges(before: Company, input: UpdateCompanyInput): { old: Fields; new: Fields } {
  const keys = (Object.keys(input) as (keyof UpdateCompanyInput)[]).filter((key) => input[key] !== before[key]);
  return {
    old: Object.fromEntries(keys.map((key) => [key, before[key]])),
    new: Object.fromEntries(keys.map((key) => [key, input[key]])),
  };
}

export async function editCompany(
  { companyId, input, actorId }: { companyId: string; input: UpdateCompanyInput; actorId: string },
  store: CompanyStore,
): Promise<EditCompanyResult> {
  const before = await store.find(companyId);
  if (!before) return { ok: false, reason: 'not_found' };

  const changes = companyChanges(before, input);
  if (Object.keys(changes.new).length === 0) return { ok: true, company: before };
  const contact = changes.new.main_contact_id;
  if (typeof contact === 'string' && !(await store.isMember(companyId, contact))) return { ok: false, reason: 'not_member' };

  const write = await store.update(companyId, changes.new as UpdateCompanyInput);
  if (!write.ok) {
    if (write.code === UNIQUE_VIOLATION) return { ok: false, reason: 'name_taken' };
    throw new Error(`Failed to update company: ${write.message}`);
  }

  await store.audit({ actorId, action: 'UPDATE', companyId, ...changes });
  return { ok: true, company: write.company };
}
