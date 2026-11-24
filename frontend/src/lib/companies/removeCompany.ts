// An admin deletes a company. Only a company nobody uses can go: one with
// users or submissions is refused (the admin deactivates it instead, which
// keeps every record). The database refuses it too (profiles.company_id is
// ON DELETE RESTRICT), so a user added between the check and the delete is
// still caught. Audited with the deleted row.

import { FOREIGN_KEY_VIOLATION, type CompanyStore, type CompanyUsage } from './store';

export type RemoveCompanyResult =
  | { ok: true }
  | { ok: false; reason: 'not_found' }
  | { ok: false; reason: 'in_use'; usage: CompanyUsage };

const inUse = (usage: CompanyUsage) => usage.users > 0 || usage.submissions > 0;

export async function removeCompany(
  { companyId, actorId }: { companyId: string; actorId: string },
  store: CompanyStore,
): Promise<RemoveCompanyResult> {
  const before = await store.find(companyId);
  if (!before) return { ok: false, reason: 'not_found' };

  const usage = await store.usage(companyId);
  if (inUse(usage)) return { ok: false, reason: 'in_use', usage };

  const result = await store.remove(companyId);
  if (!result.ok) {
    if (result.code === FOREIGN_KEY_VIOLATION) return { ok: false, reason: 'in_use', usage: await store.usage(companyId) };
    throw new Error(`Failed to delete company: ${result.message}`);
  }

  await store.audit({ actorId, action: 'DELETE', companyId, old: { ...before }, new: null });
  return { ok: true };
}
