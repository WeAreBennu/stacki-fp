// Choosing your own password after an admin set a temporary one
// (profiles.must_change_password). Runs on the account page (/auth/signup)
// through PUT /api/profile.
//
// The new password must differ from the temporary one. The temporary hash is
// not readable, so the check signs in with the new password: if that works,
// it is the password already set. The probe session is signed out at once.
// GoTrue checks the same thing again when it sets the password
// (`same_password`).
//
// The password is set with the user's own session (PUT /auth/v1/user), not
// the admin API: GoTrue then signs out every other session of that user and
// keeps the current one, so they stay signed in after the account page. The
// admin API's password update signs out every session, the current one too.

import { createClient } from '@supabase/supabase-js';
import { createServerClient } from '@/lib/db/supabase';
import { createAuditLogEntry } from '@/lib/audit/auditService';
import { passwordSchema } from './validation';

export const SAME_PASSWORD_MESSAGE = 'Choose a password different from the temporary one';
export const PASSWORD_NOT_EXPECTED_MESSAGE = 'Your password can only be changed here after an admin sets a temporary one';

export type PasswordStep = { ok: true; password: string | null } | { ok: false; message: string };

// What the account page must do about a password: nothing, or set this one.
export function passwordStep(mustChangePassword: boolean, newPassword: unknown): PasswordStep {
  if (!mustChangePassword) {
    return newPassword === undefined ? { ok: true, password: null } : { ok: false, message: PASSWORD_NOT_EXPECTED_MESSAGE };
  }
  const parsed = passwordSchema.safeParse(newPassword ?? '');
  return parsed.success ? { ok: true, password: parsed.data } : { ok: false, message: parsed.error.issues[0].message };
}

export interface OwnPasswordDeps {
  // True if `password` is already this account's password.
  passwordWorks: (email: string, password: string) => Promise<boolean>;
  // Sets the password through the user's own session. 'same' if GoTrue says
  // it is the current password.
  setPassword: (accessToken: string, password: string) => Promise<'ok' | 'same'>;
  clearMustChange: (userId: string) => Promise<void>;
  audit: (userId: string) => Promise<void>;
}

export type ChangeResult = { ok: true } | { ok: false; message: string };

export async function changeOwnPassword(
  input: { userId: string; email: string; password: string; accessToken: string },
  deps: OwnPasswordDeps
): Promise<ChangeResult> {
  if (await deps.passwordWorks(input.email, input.password)) return { ok: false, message: SAME_PASSWORD_MESSAGE };
  if ((await deps.setPassword(input.accessToken, input.password)) === 'same') {
    return { ok: false, message: SAME_PASSWORD_MESSAGE };
  }
  await deps.clearMustChange(input.userId);
  await deps.audit(input.userId);
  return { ok: true };
}

// The real I/O, used by the API route.
export const ownPasswordDeps: OwnPasswordDeps = {
  passwordWorks: async (email, password) => {
    const probe = createClient(import.meta.env.PUBLIC_SUPABASE_URL, import.meta.env.PUBLIC_SUPABASE_ANON_KEY, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });
    const { data, error } = await probe.auth.signInWithPassword({ email, password });
    if (error || !data.session) return false;
    await probe.auth.signOut({ scope: 'local' });
    return true;
  },
  setPassword: async (accessToken, password) => {
    const response = await fetch(`${import.meta.env.PUBLIC_SUPABASE_URL}/auth/v1/user`, {
      method: 'PUT',
      headers: {
        apikey: import.meta.env.PUBLIC_SUPABASE_ANON_KEY,
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ password }),
    });
    if (response.ok) return 'ok';
    const body = await response.json().catch(() => ({}));
    if (body.error_code === 'same_password') return 'same';
    throw new Error(`Failed to set password: ${response.status} ${body.error_code ?? ''}`.trim());
  },
  clearMustChange: async (userId) => {
    const { error } = await createServerClient().from('profiles').update({ must_change_password: false }).eq('id', userId);
    if (error) throw new Error(`Failed to clear must_change_password: ${error.message}`);
  },
  audit: (userId) =>
    createAuditLogEntry({
      user_id: userId,
      action: 'UPDATE',
      resource_type: 'user',
      resource_id: userId,
      old_data: { must_change_password: true },
      new_data: { must_change_password: false, password_changed: true },
    }),
};
