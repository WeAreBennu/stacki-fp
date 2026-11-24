// User management API endpoints
// Part of Milestone 2: Admin & Permissions

import type { APIRoute } from 'astro';
import { listUsers, createUser } from '@/lib/users/userService';
import { createUserSchemaFor } from '@/lib/users/validation';
import { getClientSignInMode } from '@/lib/auth/clientSignInModeStore';
import { requireRole } from '@/lib/auth/requireRole';
import { ZodError } from 'zod';
import { safeApiErrorResponse } from '@/lib/errors/safeApiErrorResponse';
import { canonicalSiteUrl, emailLinkRedirect } from '@/lib/auth/emailLink';
import { companyAssignable } from '@/lib/companies/companyQueries';
import { createServerClient } from '@/lib/db/supabase';
import { COMPANY_INACTIVE_MESSAGE } from '@/lib/users/editUserResponse';

export const prerender = false;

export const GET: APIRoute = async ({ locals }) => {
  const authResult = requireRole(locals, ['admin', 'developer']);
  if (authResult instanceof Response) return authResult;

  try {
    const users = await listUsers();
    return new Response(JSON.stringify(users), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    return safeApiErrorResponse(error);
  }
};

export const POST: APIRoute = async ({ request, locals }) => {
  const authResult = requireRole(locals, ['admin']);
  if (authResult instanceof Response) return authResult;

  try {
    const body = await request.json();
    
    // Validate input with Zod
    const mode = await getClientSignInMode();
    const validatedData = createUserSchemaFor(mode).parse(body);

    // The picked company must still be active (#198).
    if (validatedData.company_id && !(await companyAssignable(createServerClient(), validatedData.company_id))) {
      return new Response(JSON.stringify({
        error: COMPANY_INACTIVE_MESSAGE,
        details: [{ path: ['company_id'], message: COMPANY_INACTIVE_MESSAGE }],
      }), { status: 400, headers: { 'Content-Type': 'application/json' } });
    }

    const siteUrl = canonicalSiteUrl(import.meta.env.PUBLIC_SITE_URL, new URL(request.url).origin);
    const user = await createUser(validatedData, { mode, inviteRedirectTo: emailLinkRedirect(siteUrl), actorId: authResult.id });
    return new Response(JSON.stringify(user), {
      status: 201,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    if (error instanceof ZodError) {
      return new Response(JSON.stringify({ 
        error: 'Validation failed',
        details: error.issues 
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    return safeApiErrorResponse(error);
  }
};
