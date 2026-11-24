// The I/O of POST /auth/confirm (src/pages/auth/confirm.astro): the "Continue
// signing in" button posts the link's token_hash and type here. Checks the
// POST came from our own page, verifies the token with a cookie-writing
// server client, and returns where to send the browser. The decisions are in
// ./emailLink.ts.

import { getUser } from '@/lib/users/userService';
import { requirePasswordChange } from '@/lib/users/requirePasswordChange';
import { createCookieJar } from './cookieJar';
import { createSessionClient, type CookieWriter } from './sessionClient';
import { getClientSignInMode } from './clientSignInModeStore';
import {
  INVALID_LINK_OUTCOME,
  confirmEmailLink,
  isSameOriginPost,
  siteOriginsFor,
  type ConfirmDeps,
} from './emailLink';

async function formParams(request: Request): Promise<URLSearchParams> {
  const form = await request.formData();
  const params = new URLSearchParams();
  for (const [key, value] of form) if (typeof value === 'string') params.set(key, value);
  return params;
}

// Returns the path to redirect to. Writes session cookies only on a sign-in.
export async function handleConfirmPost(request: Request, cookies: CookieWriter): Promise<string> {
  const headers = { origin: request.headers.get('origin'), secFetchSite: request.headers.get('sec-fetch-site') };
  if (!isSameOriginPost(headers, siteOriginsFor(request.url, import.meta.env.PUBLIC_SITE_URL))) {
    return INVALID_LINK_OUTCOME.location;
  }

  const jar = createCookieJar();
  const client = createSessionClient(request, jar.writer);
  try {
    const deps: ConfirmDeps = {
      verify: async ({ tokenHash, type }) => {
        const { data, error } = await client.auth.verifyOtp({ token_hash: tokenHash, type });
        const userId = data.session ? data.user?.id : undefined;
        return !error && userId ? { ok: true, userId } : { ok: false, errorMessage: error?.message ?? null };
      },
      loadProfile: getUser,
      mode: await getClientSignInMode(),
      requirePasswordChange,
    };
    const outcome = await confirmEmailLink(await formParams(request), deps);
    if (outcome.keepSession) jar.flushTo(cookies);
    return outcome.location;
  } catch {
    // Auth or database outage: never leave the visitor on a blank page.
    return INVALID_LINK_OUTCOME.location;
  }
}
