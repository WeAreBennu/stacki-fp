// PUT /api/profile/password { current_password, new_password, confirm_password }:
// the signed-in user changes their own password from My account (/account).
// Only for someone who signs in with a password (usesPassword): a client in
// email_link mode has none and is refused. The current password is checked
// on the server before anything changes (src/lib/users/changePassword.ts).

import type { APIRoute } from 'astro';
import { requireRole } from '@/lib/auth/requireRole';
import { requestAccessToken } from '@/lib/auth/sessionClient';
import { getClientSignInMode } from '@/lib/auth/clientSignInModeStore';
import { signInModeFor, usesPassword } from '@/lib/auth/clientSignInMode';
import { changePasswordBodySchema, changePasswordErrors } from '@/lib/validation/newPassword';
import { changePassword, changePasswordDeps } from '@/lib/users/changePassword';
import { safeApiErrorResponse } from '@/lib/errors/safeApiErrorResponse';

export const prerender = false;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
const invalid = (details: Record<string, string | undefined>) => json({ error: 'Validation failed', details }, 400);

export const PUT: APIRoute = async ({ locals, request, cookies }) => {
  const user = requireRole(locals);
  if (user instanceof Response) return user;

  try {
    if (!usesPassword(user.role, await signInModeFor(user.role, getClientSignInMode))) {
      return json({ error: 'Your account signs in with the email link and has no password' }, 403);
    }
    const parsed = changePasswordBodySchema.safeParse(await request.json().catch(() => undefined));
    if (!parsed.success) return invalid({ form: 'Send the current password, the new password and its confirmation' });
    const errors = changePasswordErrors(parsed.data);
    if (Object.keys(errors).length > 0) return invalid(errors);

    const accessToken = await requestAccessToken(request, cookies);
    if (!accessToken) return json({ error: 'Unauthorized' }, 401);
    const { current_password: currentPassword, new_password: newPassword } = parsed.data;
    const result = await changePassword({ userId: user.id, email: user.email, accessToken, currentPassword, newPassword }, changePasswordDeps);
    return result.ok ? json({ ok: true }) : invalid(result.details);
  } catch (error) {
    return safeApiErrorResponse(error);
  }
};
