// An admin links a client to a company from the company page (#199): a
// client with no company joins it, and one from another company moves to it.
// Their past submissions stay under the company they were submitted for
// (build_sheets.company_id never changes). The company must be active. This
// is a user edit of company_id (../../users/editUser.ts), so it is audited the
// same way, and a main contact who leaves their old company is cleared and
// audited there.

import { editUser, type EditUserDeps, type EditUserResult } from '@/lib/users/editUser';

export type AssignClientResult = EditUserResult | { ok: false; reason: 'not_client' };

export async function assignClient(
  { companyId, userId, actorId }: { companyId: string; userId: string; actorId: string },
  deps: EditUserDeps,
): Promise<AssignClientResult> {
  const user = await deps.getProfile(userId);
  if (!user) return { ok: false, reason: 'not_found' };
  if (user.role !== 'client') return { ok: false, reason: 'not_client' };
  return editUser({ userId, actorId, input: { company_id: companyId } }, deps);
}
