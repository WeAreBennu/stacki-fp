// POST /api/auth/password-reset { email }: "forgot your password?". Public
// (no session). Answers RESET_REQUESTED_MESSAGE for every well-formed email,
// so it never reveals whether an address has an account; who actually gets
// the email is decided in src/lib/auth/forgotPassword.ts. JSON only: a
// cross-site form cannot post here without a CORS preflight.

import type { APIRoute } from 'astro';
import { logger } from '@/lib/logging/logger';
import { canonicalSiteUrl, emailLinkRedirect } from '@/lib/auth/emailLink';
import { getClientSignInMode } from '@/lib/auth/clientSignInModeStore';
import { findResetAccount, sendPasswordResetEmail } from '@/lib/auth/passwordResetEmail';
import { RESET_REQUESTED_MESSAGE, forgotPasswordSchema, requestPasswordReset } from '@/lib/auth/forgotPassword';

export const prerender = false;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

export const POST: APIRoute = async ({ request, url }) => {
  if (!request.headers.get('content-type')?.includes('application/json')) return json({ error: 'Expected JSON' }, 415);
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Invalid JSON' }, 400);
  }
  const parsed = forgotPasswordSchema.safeParse(body);
  if (!parsed.success) return json({ error: 'Validation failed', details: { email: parsed.error.issues[0].message } }, 400);

  const redirectTo = emailLinkRedirect(canonicalSiteUrl(import.meta.env.PUBLIC_SITE_URL, url.origin));
  await requestPasswordReset(parsed.data.email, {
    findAccount: findResetAccount,
    loadMode: getClientSignInMode,
    sendResetEmail: (email) => sendPasswordResetEmail(email, redirectTo),
    logError: (message, context) => logger.error(message, context),
  });
  return json({ message: RESET_REQUESTED_MESSAGE });
};
