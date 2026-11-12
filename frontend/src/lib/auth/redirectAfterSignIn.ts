// Where to send someone right after they sign in (password or magic link).
// Asks the server who they are, so role and account completion come from the
// verified profile, not from anything the browser holds.

import { authFetch } from '@/lib/db/authFetch';
import { homeFor } from './routeAccess';
import { PASSWORD_NOT_ALLOWED } from './signInRefusal';

export type SignInResolution =
  | { ok: true; destination: string }
  | { ok: false; reason: 'deactivated' | typeof PASSWORD_NOT_ALLOWED | 'unverified' };

export async function redirectAfterSignIn(): Promise<SignInResolution> {
  const response = await authFetch('/api/auth/me');
  if (!response.ok) {
    if (response.status === 403) {
      const body = await response.json().catch(() => ({}));
      if (body.code === 'account_deactivated') return { ok: false, reason: 'deactivated' };
      if (body.code === PASSWORD_NOT_ALLOWED) return { ok: false, reason: PASSWORD_NOT_ALLOWED };
    }
    return { ok: false, reason: 'unverified' };
  }
  return { ok: true, destination: homeFor(await response.json()) };
}
