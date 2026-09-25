// Set or revoke a user's US person verification. Admin only (developers
// cannot), never on your own account, and audited. Verified US persons may
// view ITAR controlled submissions.

import type { APIRoute } from 'astro';
import { z } from 'zod';
import { requireRole } from '@/lib/auth/requireRole';
import { userIdSchema } from '@/lib/users/validation';
import { setUsPersonVerified } from '@/lib/users/setUsPersonVerified';
import { safeApiErrorResponse } from '@/lib/errors/safeApiErrorResponse';

export const prerender = false;

const bodySchema = z.object({ verified: z.boolean() }).strict();

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

export const POST: APIRoute = async ({ params, request, locals }) => {
  const authResult = requireRole(locals, ['admin']);
  if (authResult instanceof Response) return authResult;

  const id = userIdSchema.safeParse({ id: params.id });
  if (!id.success) return json({ error: 'Invalid user ID' }, 400);
  if (id.data.id === authResult.id) {
    return json({ error: 'Another admin must verify your own US person status' }, 403);
  }

  const body = bodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return json({ error: 'Body must be { "verified": true | false }' }, 400);

  try {
    return json(await setUsPersonVerified(id.data.id, body.data.verified, authResult.id));
  } catch (error) {
    if (error instanceof Error && error.message === 'User not found') return json({ error: error.message }, 404);
    return safeApiErrorResponse(error);
  }
};
