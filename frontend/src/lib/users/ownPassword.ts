// Choosing your own password after an admin set a temporary one, or after a
// password reset link (both set profiles.must_change_password). Runs on the
// account page (/auth/signup) through PUT /api/profile.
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
import { SAME_PASSWORD_MESSAGE } from '@/lib/validation/newPassword';

export { SAME_PASSWORD_MESSAGE };
export const PROBE_FAILED_MESSAGE = 'Could not check your new password. Try again.';

// What the probe sign-in says about the new password. Only a clear "invalid
// credentials" means it differs; any other failure (rate limit, outage, a
// refusal by the access token hook) is 'unknown', and the change is refused:
// the check fails closed instead of being skipped.
export type ProbeResult = 'matches' | 'differs' | 'unknown';

export function probeResult(attempt: {
  session: unknown;
  error: { code?: string; status?: number; message?: string } | null;
}): ProbeResult {
  if (!attempt.error) return attempt.session ? 'matches' : 'unknown';
  const { code, status, message = '' } = attempt.error;
  const invalidCredentials = code === 'invalid_credentials' || (status === 400 && /invalid login credentials/i.test(message));
  return invalidCredentials ? 'differs' : 'unknown';
}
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
  // Signs in with `password` to see whether it is already this account's.
  probePassword: (email: string, password: string) => Promise<ProbeResult>;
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
  const probe = await deps.probePassword(input.email, input.password);
  if (probe === 'matches') return { ok: false, message: SAME_PASSWORD_MESSAGE };
  if (probe === 'unknown') return { ok: false, message: PROBE_FAILED_MESSAGE };
  if ((await deps.setPassword(input.accessToken, input.password)) === 'same') {
    return { ok: false, message: SAME_PASSWORD_MESSAGE };
  }
  await deps.clearMustChange(input.userId);
  await deps.audit(input.userId);
  return { ok: true };
}

// The real I/O, used by the API route.
export const ownPasswordDeps: OwnPasswordDeps = {
  probePassword: async (email, password) => {
    const probe = createClient(import.meta.env.PUBLIC_SUPABASE_URL, import.meta.env.PUBLIC_SUPABASE_ANON_KEY, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });
    const { data, error } = await probe.auth.signInWithPassword({ email, password });
    if (data.session) await probe.auth.signOut({ scope: 'local' });
    return probeResult({ session: data.session, error });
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
