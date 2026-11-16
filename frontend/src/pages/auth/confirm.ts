// Lands every email sign-in link (invite and magic link):
//   /auth/confirm?token_hash=<hash>&type=<invite|magiclink>
// Verifies the token server-side, so the link works in any browser, then
// sends the user to their home. A refused or bad link goes to /auth/login
// with a `reason` notice and no session. The decision lives in
// src/lib/auth/emailLink.ts; this route only does the I/O.

import type { APIRoute } from 'astro';
import { INVALID_LINK_OUTCOME, confirmEmailLink, type ConfirmDeps } from '@/lib/auth/emailLink';
import { createCookieJar } from '@/lib/auth/cookieJar';
import { createSessionClient } from '@/lib/auth/sessionClient';
import { getUser } from '@/lib/users/userService';
import { getClientSignInMode } from '@/lib/auth/clientSignInModeStore';

export const prerender = false;

export const GET: APIRoute = async ({ request, url, cookies, redirect }) => {
  const jar = createCookieJar();
  const client = createSessionClient(request, jar.writer);

  try {
    const deps: ConfirmDeps = {
      verify: async ({ tokenHash, type }) => {
        const { data, error } = await client.auth.verifyOtp({ token_hash: tokenHash, type });
        return error || !data.session ? null : (data.user?.id ?? null);
      },
      loadProfile: getUser,
      mode: await getClientSignInMode(),
    };
    const outcome = await confirmEmailLink(url.searchParams, deps);
    if (outcome.keepSession) jar.flushTo(cookies);
    return redirect(outcome.location);
  } catch {
    // Auth or database outage: never leave the visitor on a blank page.
    return redirect(INVALID_LINK_OUTCOME.location);
  }
};
