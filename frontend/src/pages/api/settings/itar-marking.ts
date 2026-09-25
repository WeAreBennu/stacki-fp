// The ITAR marking text shown on controlled forms and submissions.
// Anyone signed in can read it; only admins can change it (audited).

import type { APIRoute } from 'astro';
import { z } from 'zod';
import { requireRole } from '@/lib/auth/requireRole';
import { getItarMarking, setItarMarking } from '@/lib/confidential/marking';
import { safeApiErrorResponse } from '@/lib/errors/safeApiErrorResponse';

export const prerender = false;

const bodySchema = z
  .object({
    value: z.string().trim().min(1, 'Marking text is required').max(4000, 'Marking text must be 4000 characters or fewer'),
  })
  .strict();

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

export const GET: APIRoute = async ({ locals }) => {
  const authResult = requireRole(locals);
  if (authResult instanceof Response) return authResult;
  return json({ value: await getItarMarking() });
};

export const PUT: APIRoute = async ({ request, locals }) => {
  const authResult = requireRole(locals, ['admin']);
  if (authResult instanceof Response) return authResult;

  const body = bodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) {
    return json({ error: body.error.issues[0]?.message ?? 'Invalid body' }, 400);
  }

  try {
    return json({ value: await setItarMarking(body.data.value, authResult.id) });
  } catch (error) {
    return safeApiErrorResponse(error);
  }
};
