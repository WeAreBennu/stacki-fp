// One client's membership of a company (#199), by ids (an internal API
// route; page URLs use the company slug). Admins only.
// PUT links the client to this company: one with no company joins it, one
// from another company moves here (their past submissions stay under the
// company they were submitted for). DELETE removes the client from this
// company: they keep their account and submissions but cannot work on a
// build sheet until linked again. Both are audited.

import type { APIRoute } from 'astro';
import { requireRole } from '@/lib/auth/requireRole';
import { safeApiErrorResponse } from '@/lib/errors/safeApiErrorResponse';
import { createServerClient } from '@/lib/db/supabase';
import { editUserDeps } from '@/lib/users/editUserDeps';
import { assignClient } from '@/lib/companies/clients/assignClient';
import { unlinkClient } from '@/lib/companies/clients/unlinkClient';
import { assignClientResponse, unlinkClientResponse } from '@/lib/companies/clients/membershipResponses';
import { companyIdSchema } from '@/lib/companies/validation';
import { json } from '@/lib/companies/companyResponses';

export const prerender = false;

type Ids = { companyId: string; userId: string };

function membershipIds(params: Record<string, string | undefined>): Ids | Response {
  const companyId = companyIdSchema.safeParse(params.id);
  const userId = companyIdSchema.safeParse(params.userId);
  if (!companyId.success || !userId.success) return json({ error: 'Invalid company or user ID' }, 400);
  return { companyId: companyId.data, userId: userId.data };
}

export const PUT: APIRoute = async ({ locals, params }) => {
  const user = requireRole(locals, ['admin']);
  if (user instanceof Response) return user;
  const ids = membershipIds(params);
  if (ids instanceof Response) return ids;

  try {
    const deps = editUserDeps(createServerClient());
    return assignClientResponse(await assignClient({ ...ids, actorId: user.id }, deps));
  } catch (error) {
    return safeApiErrorResponse(error);
  }
};

export const DELETE: APIRoute = async ({ locals, params }) => {
  const user = requireRole(locals, ['admin']);
  if (user instanceof Response) return user;
  const ids = membershipIds(params);
  if (ids instanceof Response) return ids;

  try {
    const deps = editUserDeps(createServerClient());
    return unlinkClientResponse(await unlinkClient({ ...ids, actorId: user.id }, deps));
  } catch (error) {
    return safeApiErrorResponse(error);
  }
};
