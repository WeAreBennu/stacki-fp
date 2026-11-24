// An admin changes a user's details, sign-in email or status (#197). Only
// the fields that differ are written, and the change is audited with old and
// new values.
//
// An email lives twice: the sign-in (auth.users) and profiles.email. The
// sign-in is changed first, then the profile. When the profile write fails,
// the sign-in email is put back, so the two never disagree; if even that
// fails, the error says so for an operator to fix by hand. An email another
// account uses is refused before anything is written.
//
// A company change (#198) must name an active company, and a client must
// keep one: clearing a client's company, or making a user without one a
// client, is refused (./companyRule.ts). A user who leaves the company they
// were the main contact of is no longer its main contact (#199); that is
// audited too (./mainContactLoss.ts).

import type { UpdateUserInput, User } from './types';
import { companyRefusal, type CompanyRefusal } from './companyRule';
import { mainContactAtRisk, recordMainContactLoss, type MainContactDeps } from './mainContactLoss';

type Fields = Partial<Record<keyof UpdateUserInput, unknown>>;
export interface UserChanges { old: Fields; new: Fields }

export type ProfileWrite = { ok: true; user: User } | { ok: false; code: string; message: string };

export interface EditUserDeps extends MainContactDeps {
  getProfile: (id: string) => Promise<User | null>;
  emailTaken: (email: string, exceptId: string) => Promise<boolean>;
  // Throws on any failure other than the email being taken.
  setAuthEmail: (id: string, email: string) => Promise<'ok' | 'taken'>;
  updateProfile: (id: string, changes: UpdateUserInput) => Promise<ProfileWrite>;
  // The company exists and is active.
  companyAssignable: (companyId: string) => Promise<boolean>;
  audit: (entry: { actorId: string; userId: string } & UserChanges) => Promise<void>;
}

export type EditUserResult = { ok: true; user: User } | { ok: false; reason: 'not_found' | 'email_taken' | CompanyRefusal };

const UNIQUE_VIOLATION = '23505';

export function userChanges(before: User, input: UpdateUserInput): UserChanges {
  const keys = (Object.keys(input) as (keyof UpdateUserInput)[]).filter((key) => input[key] !== before[key]);
  return {
    old: Object.fromEntries(keys.map((key) => [key, before[key]])),
    new: Object.fromEntries(keys.map((key) => [key, input[key]])),
  };
}

// Puts the sign-in email back; returns why that failed, or null.
async function restoreEmail(deps: EditUserDeps, before: User): Promise<string | null> {
  try {
    await deps.setAuthEmail(before.id, before.email);
    return null;
  } catch (error) {
    return (error as Error).message;
  }
}

async function changeSignInEmail(deps: EditUserDeps, id: string, email: string): Promise<boolean> {
  if (await deps.emailTaken(email, id)) return false;
  return (await deps.setAuthEmail(id, email)) === 'ok';
}

export async function editUser(
  { userId, actorId, input }: { userId: string; actorId: string; input: UpdateUserInput },
  deps: EditUserDeps,
): Promise<EditUserResult> {
  const before = await deps.getProfile(userId);
  if (!before) return { ok: false, reason: 'not_found' };

  const changes = userChanges(before, input);
  if (Object.keys(changes.new).length === 0) return { ok: true, user: before };

  const refusal = await companyRefusal(before, changes.new as UpdateUserInput, deps.companyAssignable);
  if (refusal) return { ok: false, reason: refusal };

  const email = changes.new.email as string | undefined;
  if (email && !(await changeSignInEmail(deps, userId, email))) return { ok: false, reason: 'email_taken' };

  const lostContact = await mainContactAtRisk(deps, userId, changes.new);
  const write = await deps.updateProfile(userId, changes.new as UpdateUserInput);
  if (!write.ok) {
    const rollbackError = email ? await restoreEmail(deps, before) : null;
    if (write.code === UNIQUE_VIOLATION && email && !rollbackError) return { ok: false, reason: 'email_taken' };
    const rollback = rollbackError ? ` (and the sign-in email could not be put back: ${rollbackError})` : '';
    throw new Error(`Failed to update user: ${write.message}${rollback}`);
  }

  await deps.audit({ actorId, userId, ...changes });
  await recordMainContactLoss(deps, { actorId, userId, companyId: lostContact });
  return { ok: true, user: write.user };
}
