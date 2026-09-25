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

export async function resolveUser(request: Request, cookies: CookieWriter): Promise<App.Locals['user']> {
  try {
    const id = await authUserId(request, cookies);
    if (!id) return null;

    const profile = await getUser(id);
    if (!profile || !profile.is_active) return null;

    return {
      id: profile.id,
      email: profile.email,
      role: profile.role,
      profileComplete: isProfileComplete(profile),
      usPerson: profile.us_person_verified === true,
    };
  } catch {
    // Invalid/expired token or auth outage: treat as signed out.
    return null;
  }
}
