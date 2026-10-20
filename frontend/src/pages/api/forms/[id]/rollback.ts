// Form schema API - Roll back to an earlier revision
// Developer-only endpoint (QP team). Creates a new revision and an audit entry.

import type { APIRoute } from 'astro';
import { ZodError } from 'zod';
import { rollbackFormSchemaInput } from '@/lib/forms/validation';
import { rollbackFormSchema } from '@/lib/forms/rollbackFormSchema';
import { FormNotFoundError, FormVersionNotFoundError } from '@/lib/forms/formErrors';
import { requireRole } from '@/lib/auth/requireRole';
import { safeApiErrorResponse } from '@/lib/errors/safeApiErrorResponse';

export const prerender = false;

export const POST: APIRoute = async ({ params, request, locals }) => {
  const authResult = requireRole(locals, ['developer']);
  if (authResult instanceof Response) return authResult;

  const { id } = params;
  if (!id) {
    return new Response(JSON.stringify({ error: 'Form ID required' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  try {
    const body = await request.json();
    const input = rollbackFormSchemaInput.parse(body);

    const schema = await rollbackFormSchema(id, input.revision, {
      editedBy: authResult.id,
      editReason: input.edit_reason,
    });

    return new Response(JSON.stringify(schema), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    if (error instanceof ZodError) {
      return new Response(
        JSON.stringify({ error: 'Validation failed', details: error.issues }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (error instanceof FormNotFoundError || error instanceof FormVersionNotFoundError) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    return safeApiErrorResponse(error);
  }
};
