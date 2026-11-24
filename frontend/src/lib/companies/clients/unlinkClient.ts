// An admin removes a client from a company (#199). They keep their account
// and their submissions (which stay under this company), but cannot open,
// save or send a build sheet until an admin links them to a company again
// (../../flows/companyGuard.ts). This is the only way to leave a client
// without a company: the user edit dialog still refuses clearing it
// (../../users/companyRule.ts). Audited like a user edit; if they were the
// main contact, the cleared main contact is audited too.

import type { EditUserDeps } from '@/lib/users/editUser';
import { mainContactAtRisk, recordMainContactLoss } from '@/lib/users/mainContactLoss';
import type { User } from '@/lib/users/types';

export type UnlinkClientResult = { ok: true; user: User } | { ok: false; reason: 'not_member' };

type UnlinkDeps = Pick<EditUserDeps, 'getProfile' | 'updateProfile' | 'audit' | 'mainContactCompany' | 'auditMainContactCleared'>;

export async function unlinkClient(
  { companyId, userId, actorId }: { companyId: string; userId: string; actorId: string },
  deps: UnlinkDeps,
): Promise<UnlinkClientResult> {
  const user = await deps.getProfile(userId);
  if (!user || user.company_id !== companyId) return { ok: false, reason: 'not_member' };

  const change = { company_id: null };
  const lostContact = await mainContactAtRisk(deps, userId, change);
  const write = await deps.updateProfile(userId, change);
  if (!write.ok) throw new Error(`Failed to remove the client from the company: ${write.message}`);

  await deps.audit({ actorId, userId, old: { company_id: companyId }, new: change });
  await recordMainContactLoss(deps, { actorId, userId, companyId: lostContact });
  return { ok: true, user: write.user };
}
