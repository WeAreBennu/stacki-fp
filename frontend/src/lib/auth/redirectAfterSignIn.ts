// Where to send someone right after they sign in (password or magic link).
// Asks the server who they are, so role and account completion come from the
// verified profile, not from anything the browser holds. Null means the
// account could not be verified (e.g. deactivated) and they should not proceed.

import { authFetch } from '@/lib/db/authFetch';
import { homeFor } from './routeAccess';

export async function redirectAfterSignIn(): Promise<string | null> {
  const response = await authFetch('/api/auth/me');
  if (!response.ok) return null;
  return homeFor(await response.json());
}
