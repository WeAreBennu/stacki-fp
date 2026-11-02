// Resolves the signed-in user for a request. API calls from authFetch send
// `Authorization: Bearer <token>`; page loads carry the session cookie. A
// Bearer header wins and is never silently replaced by the cookie.

import { createServerClient } from '@/lib/db/supabase';
import { getUser } from '@/lib/users/userService';
import { isProfileComplete } from '@/lib/users/profileCompletion';
import { createSessionClient, type CookieWriter } from './sessionClient';

async function authUserId(request: Request, cookies: CookieWriter): Promise<string | null> {
  const token = request.headers.get('authorization')?.match(/^Bearer (.+)$/i)?.[1];
  const { data, error } = token
    ? await createServerClient().auth.getUser(token)
    : await createSessionClient(request, cookies).auth.getUser();
  return !error && data.user ? data.user.id : null;
}

export interface ResolvedUser {
  user: App.Locals['user'];
  // True only when the profile row exists but is deactivated, so callers
  // (e.g. /api/auth/me) can tell that apart from "no profile" or "auth
  // outage" and avoid telling an unrelated failure "This account is
  // deactivated".
  accountInactive: boolean;
}

export async function resolveUser(request: Request, cookies: CookieWriter): Promise<ResolvedUser> {
  try {
    const id = await authUserId(request, cookies);
    if (!id) return { user: null, accountInactive: false };

    const profile = await getUser(id);
    if (!profile) return { user: null, accountInactive: false };
    if (!profile.is_active) return { user: null, accountInactive: true };

    return {
      user: { id: profile.id, email: profile.email, role: profile.role, profileComplete: isProfileComplete(profile) },
      accountInactive: false,
    };
  } catch {
    // Invalid/expired token or auth outage: treat as signed out.
    return { user: null, accountInactive: false };
  }
}
