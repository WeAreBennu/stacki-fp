// One client company (#198), by id (an internal API route; page URLs use the
// slug). PATCH changes its details or status, DELETE removes it when nobody
// uses it (409 with the usage otherwise, so the page offers deactivating).
// Admins only.

import type { APIRoute } from 'astro';
import { requireRole } from '@/lib/auth/requireRole';
import { safeApiErrorResponse } from '@/lib/errors/safeApiErrorResponse';
import { createServerClient } from '@/lib/db/supabase';
import { editCompany } from '@/lib/companies/editCompany';
import { removeCompany } from '@/lib/companies/removeCompany';
import { companyIdSchema, updateCompanySchema } from '@/lib/companies/validation';
import { supabaseCompanyStore } from '@/lib/companies/supabaseCompanyStore';
import { editCompanyResponse, json, removeCompanyResponse, validationResponse } from '@/lib/companies/companyResponses';

export const prerender = false;

export const PATCH: APIRoute = async ({ locals, params, request }) => {
  const user = requireRole(locals, ['admin']);
  if (user instanceof Response) return user;

  const id = companyIdSchema.safeParse(params.id);
  if (!id.success) return json({ error: 'Invalid company ID' }, 400);
  const parsed = updateCompanySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return validationResponse(parsed.error);

  try {
    const store = supabaseCompanyStore(createServerClient());
    return editCompanyResponse(await editCompany({ companyId: id.data, input: parsed.data, actorId: user.id }, store));
  } catch (error) {
    return safeApiErrorResponse(error);
  }
};

export const DELETE: APIRoute = async ({ locals, params }) => {
  const user = requireRole(locals, ['admin']);
  if (user instanceof Response) return user;

  const id = companyIdSchema.safeParse(params.id);
  if (!id.success) return json({ error: 'Invalid company ID' }, 400);

  try {
    const store = supabaseCompanyStore(createServerClient());
    return removeCompanyResponse(await removeCompany({ companyId: id.data, actorId: user.id }, store));
  } catch (error) {
    return safeApiErrorResponse(error);
  }
};
