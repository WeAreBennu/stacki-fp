// A company's users for its page (#199): name, email, role, status and last
// sign-in. Admins only, like the page. New clients are created through
// POST /api/users with the company; linking, moving and removing go through
// ./clients/[userId].ts.

import type { APIRoute } from 'astro';
import { requireRole } from '@/lib/auth/requireRole';
import { safeApiErrorResponse } from '@/lib/errors/safeApiErrorResponse';
import { createServerClient } from '@/lib/db/supabase';
import { companyMembers } from '@/lib/companies/clients/companyMembers';
import { companyIdSchema } from '@/lib/companies/validation';
import { json } from '@/lib/companies/companyResponses';

export const prerender = false;

export const GET: APIRoute = async ({ locals, params }) => {
  const user = requireRole(locals, ['admin']);
  if (user instanceof Response) return user;

  const id = companyIdSchema.safeParse(params.id);
  if (!id.success) return json({ error: 'Invalid company ID' }, 400);

  try {
    return json(await companyMembers(createServerClient(), id.data));
  } catch (error) {
    return safeApiErrorResponse(error);
  }
};
