// An admin sets a new temporary password for a user (there is no email-based
// reset). Admin-only. The user must choose their own on their next sign-in.
// Refused for a client in `email_link` mode: they have no password.

import type { APIRoute } from 'astro';
import { getUser, resetUserPassword } from '@/lib/users/userService';
import { resetPasswordSchema, userIdSchema } from '@/lib/users/validation';
import { requireRole } from '@/lib/auth/requireRole';
import { usesPassword } from '@/lib/auth/clientSignInMode';
import { getClientSignInMode } from '@/lib/auth/clientSignInModeStore';
import { safeApiErrorResponse } from '@/lib/errors/safeApiErrorResponse';

export const prerender = false;

const json = (body: unknown, status: number) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

export const POST: APIRoute = async ({ params, request, locals }) => {
  const admin = requireRole(locals, ['admin']);
  if (admin instanceof Response) return admin;

  const id = userIdSchema.safeParse({ id: params.id });
  if (!id.success) return json({ error: 'Invalid user ID' }, 400);

  const body = resetPasswordSchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return json({ error: body.error.issues[0].message }, 400);

  try {
    const target = await getUser(id.data.id);
    if (!target) return json({ error: 'User not found' }, 404);
    if (!usesPassword(target.role, await getClientSignInMode())) {
      return json({ error: 'Clients sign in with the email link and have no password' }, 400);
    }

    await resetUserPassword({ userId: target.id, password: body.data.password, actorId: admin.id });
    return json({ ok: true }, 200);
  } catch (error) {
    return safeApiErrorResponse(error);
  }
};
