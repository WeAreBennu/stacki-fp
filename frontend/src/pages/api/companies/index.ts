// Client companies (#198). GET lists them for staff (?active=true: only
// the active ones, as id and name, for a company picker). POST adds one;
// only admins, as only admins manage users and companies.

import type { APIRoute } from 'astro';
import { requireRole } from '@/lib/auth/requireRole';
import { safeApiErrorResponse } from '@/lib/errors/safeApiErrorResponse';
import { createServerClient } from '@/lib/db/supabase';
import { activeCompanyOptions, listCompanies } from '@/lib/companies/companyQueries';
import { createCompany } from '@/lib/companies/createCompany';
import { createCompanySchema } from '@/lib/companies/validation';
import { supabaseCompanyStore } from '@/lib/companies/supabaseCompanyStore';
import { createCompanyResponse, json, validationResponse } from '@/lib/companies/companyResponses';

export const prerender = false;

export const GET: APIRoute = async ({ locals, url }) => {
  const user = requireRole(locals, ['admin', 'developer']);
  if (user instanceof Response) return user;

  try {
    const supabase = createServerClient();
    const onlyActive = url.searchParams.get('active') === 'true';
    return json(onlyActive ? await activeCompanyOptions(supabase) : await listCompanies(supabase));
  } catch (error) {
    return safeApiErrorResponse(error);
  }
};

export const POST: APIRoute = async ({ locals, request }) => {
  const user = requireRole(locals, ['admin']);
  if (user instanceof Response) return user;

  const parsed = createCompanySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return validationResponse(parsed.error);

  try {
    const result = await createCompany({ input: parsed.data, actorId: user.id }, supabaseCompanyStore(createServerClient()));
    return createCompanyResponse(result);
  } catch (error) {
    return safeApiErrorResponse(error);
  }
};
