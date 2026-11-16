// Resolves the signed-in user for a request. API calls from authFetch send
// `Authorization: Bearer <token>`; page loads carry the session cookie. A
// Bearer header wins and is never silently replaced by the cookie.
//
// How clients sign in depends on the client sign-in mode
// (src/lib/auth/clientSignInMode.ts). In `email_link` mode a client whose
// verified token was not minted by an email-link sign-in is refused: a
// password sign-in (`amr` includes `password`) and an unreadable `amr` alike.
// In `password` mode clients sign in with a password like staff. Supabase's
// own access token hook applies the same rule at the source; this is the
// app-side check. The profile and the mode are read on every request
// (the mode through a short cache), so a role, activation or mode change takes
// effect on the next request.

import { createServerClient } from '@/lib/db/supabase';
import { getUser } from '@/lib/users/userService';
import { isProfileComplete } from '@/lib/users/profileCompletion';
import { isStaffRole } from '@/lib/users/types';
import { createSessionClient, type CookieWriter } from './sessionClient';
import { isEmailLinkSession } from './signInMethods';
import { mustChangePasswordNow, requiresEmailLinkSession, type ClientSignInMode } from './clientSignInMode';
import { getClientSignInMode } from './clientSignInModeStore';

interface VerifiedSession {
  id: string;
  // The access token `id` was verified from, for reading its `amr` claim.
  accessToken: string | null;
}

async function verifiedSession(request: Request, cookies: CookieWriter): Promise<VerifiedSession | null> {
  const token = request.headers.get('authorization')?.match(/^Bearer (.+)$/i)?.[1];
  if (token) {
    const { data, error } = await createServerClient().auth.getUser(token);
    return !error && data.user ? { id: data.user.id, accessToken: token } : null;
  }
  const client = createSessionClient(request, cookies);
  const { data, error } = await client.auth.getUser();
  if (error || !data.user) return null;
  const { data: sessionData } = await client.auth.getSession();
  return { id: data.user.id, accessToken: sessionData.session?.access_token ?? null };
}

export interface ResolvedUser {
  user: App.Locals['user'];
  // True only when the profile row exists but is deactivated, so callers
  // (e.g. /api/auth/me) can tell that apart from "no profile" or "auth
  // outage" and avoid telling an unrelated failure "This account is
  // deactivated".
  accountInactive: boolean;
  // True only when `user` is null because a client signed in with a password.
  passwordBlocked: boolean;
}

const signedOut: ResolvedUser = { user: null, accountInactive: false, passwordBlocked: false };

export async function resolveUser(request: Request, cookies: CookieWriter): Promise<ResolvedUser> {
  try {
    const session = await verifiedSession(request, cookies);
    if (!session) return signedOut;

    const profile = await getUser(session.id);
    if (!profile) return signedOut;
    if (!profile.is_active) return { ...signedOut, accountInactive: true };
    // Staff never depend on the mode, so only a client's request reads it.
    const mode: ClientSignInMode = isStaffRole(profile.role) ? 'password' : await getClientSignInMode();
    if (requiresEmailLinkSession(profile.role, mode) && !isEmailLinkSession(session.accessToken)) {
      return { ...signedOut, passwordBlocked: true };
    }

    return {
      user: {
        id: profile.id,
        email: profile.email,
        role: profile.role,
        profileComplete: isProfileComplete(profile),
        mustChangePassword: mustChangePasswordNow(profile, mode),
      },
      accountInactive: false,
      passwordBlocked: false,
    };
  } catch {
    // Invalid/expired token or auth outage: treat as signed out.
    return signedOut;
  }
}
