// Form access permissions API - developer/admin manage which client users
// can view/fill a given form. See supabase/migrations/20260922120000_*.sql
// and src/lib/forms/permissionsService.ts.

import type { APIRoute } from 'astro';
import { ZodError } from 'zod';
import { grantFormAccessInput } from '@/lib/forms/validation';
import { listFormPermissions, grantFormAccess, revokeFormAccess } from '@/lib/forms/permissionsService';
import { getFormSchema } from '@/lib/forms/formService';
import { requireRole } from '@/lib/auth/requireRole';
import { safeApiErrorResponse } from '@/lib/errors/safeApiErrorResponse';

export const prerender = false;

// Only forms take grants: a missing form or a module is a 404.
async function notGrantable(id: string): Promise<Response | null> {
  const schema = await getFormSchema(id);
  if (schema && schema.kind !== 'module') return null;
  return new Response(JSON.stringify({ error: 'Form not found' }), {
    status: 404,
    headers: { 'Content-Type': 'application/json' },
  });
}

export const GET: APIRoute = async ({ params, locals }) => {
  const authResult = requireRole(locals, ['admin', 'developer']);
  if (authResult instanceof Response) return authResult;

  try {
    const { id } = params;
    if (!id) {
      return new Response(JSON.stringify({ error: 'Form ID required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const missing = await notGrantable(id);
    if (missing) return missing;

    const permissions = await listFormPermissions(id);

    return new Response(JSON.stringify({ permissions }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    return safeApiErrorResponse(error);
  }
};

export const POST: APIRoute = async ({ params, request, locals }) => {
  const authResult = requireRole(locals, ['admin', 'developer']);
  if (authResult instanceof Response) return authResult;

  try {
    const { id } = params;
    if (!id) {
      return new Response(JSON.stringify({ error: 'Form ID required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const body = await request.json();
    const input = grantFormAccessInput.parse(body);

    const missing = await notGrantable(id);
    if (missing) return missing;

    const permission = await grantFormAccess(id, input.user_id, authResult.id);

    return new Response(JSON.stringify(permission), {
      status: 201,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    if (error instanceof ZodError) {
      return new Response(
        JSON.stringify({ error: 'Validation failed', details: error.issues }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    return safeApiErrorResponse(error);
  }
};

export const DELETE: APIRoute = async ({ params, request, locals }) => {
  const authResult = requireRole(locals, ['admin', 'developer']);
  if (authResult instanceof Response) return authResult;

  try {
    const { id } = params;
    if (!id) {
      return new Response(JSON.stringify({ error: 'Form ID required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const body = await request.json();
    const input = grantFormAccessInput.parse(body);

    const missing = await notGrantable(id);
    if (missing) return missing;

    await revokeFormAccess(id, input.user_id);

    return new Response(null, { status: 204 });
  } catch (error) {
    if (error instanceof ZodError) {
      return new Response(
        JSON.stringify({ error: 'Validation failed', details: error.issues }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    return safeApiErrorResponse(error);
  }
};
