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
  const authResult = requireRole(locals, ['admin', 'developer']);
  if (authResult instanceof Response) return authResult;

  try {
    const body = await request.json();
    
    // Validate input with Zod
    const mode = await getClientSignInMode();
    const validatedData = createUserSchemaFor(mode).parse(body);
    
    const siteUrl = canonicalSiteUrl(import.meta.env.PUBLIC_SITE_URL, new URL(request.url).origin);
    const user = await createUser(validatedData, { mode, inviteRedirectTo: emailLinkRedirect(siteUrl) });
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
