// Changing your own password on My account (/account), any time, through
// PUT /api/profile/password. Only for someone who signs in with a password
// (usesPassword); the route refuses everyone else.
//
// The current password is checked on the server first: a sign-in with it in a
// throwaway client (ownPasswordDeps.probePassword), signed out at once. Only
// a clear success counts; a wrong password or a failed check refuses the
// change. The new password is then set with the user's own session, like the
// forced change in ./ownPassword.ts: every other session is signed out, the
// current one is kept. The change is audited.

import { createAuditLogEntry } from '@/lib/audit/auditService';
import { SAME_PASSWORD_MESSAGE, type ChangePasswordField } from '@/lib/validation/newPassword';
import { ownPasswordDeps, type OwnPasswordDeps } from './ownPassword';

export const WRONG_CURRENT_PASSWORD_MESSAGE = 'Your current password is not correct';
export const CURRENT_CHECK_FAILED_MESSAGE = 'Could not check your current password. Try again.';

export interface ChangePasswordDeps {
  probePassword: OwnPasswordDeps['probePassword'];
  setPassword: OwnPasswordDeps['setPassword'];
  audit: (userId: string) => Promise<void>;
}

export interface ChangePasswordInput {
  userId: string;
  email: string;
  accessToken: string;
  currentPassword: string;
  newPassword: string;
}

export type ChangePasswordResult = { ok: true } | { ok: false; details: Partial<Record<ChangePasswordField, string>> };

const refuse = (field: ChangePasswordField, message: string): ChangePasswordResult => ({ ok: false, details: { [field]: message } });

export async function changePassword(input: ChangePasswordInput, deps: ChangePasswordDeps): Promise<ChangePasswordResult> {
  const probe = await deps.probePassword(input.email, input.currentPassword);
  if (probe === 'differs') return refuse('current_password', WRONG_CURRENT_PASSWORD_MESSAGE);
  if (probe === 'unknown') return refuse('current_password', CURRENT_CHECK_FAILED_MESSAGE);
  if ((await deps.setPassword(input.accessToken, input.newPassword)) === 'same') return refuse('new_password', SAME_PASSWORD_MESSAGE);
  await deps.audit(input.userId);
  return { ok: true };
}

// The real I/O, used by the API route.
export const changePasswordDeps: ChangePasswordDeps = {
  probePassword: ownPasswordDeps.probePassword,
  setPassword: ownPasswordDeps.setPassword,
  audit: (userId) =>
    createAuditLogEntry({
      user_id: userId,
      action: 'UPDATE',
      resource_type: 'user',
      resource_id: userId,
      old_data: null,
      new_data: { password_changed: true },
    }),
};
