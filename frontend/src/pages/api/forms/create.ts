// Form schema API - Create new form
// Developer-only endpoint

import type { APIRoute } from 'astro';
import { ZodError } from 'zod';
import { createFormSchema } from '@/lib/forms/formService';
import { createFormSchemaInput } from '@/lib/forms/validation';
import { requireRole } from '@/lib/auth/requireRole';
import { safeApiErrorResponse } from '@/lib/errors/safeApiErrorResponse';

export const prerender = false;

export const POST: APIRoute = async ({ request, locals }) => {
  const authResult = requireRole(locals, ['developer']);
  if (authResult instanceof Response) return authResult;

  try {
    const body = await request.json();
    const input = createFormSchemaInput.parse(body);

    const schema = await createFormSchema({
      name: input.name,
      description: input.description,
      documentNumber: input.documentNumber,
      documentRevision: input.documentRevision,
      version: input.version || 1,
      steps: input.steps,
      kind: input.kind,
      created_by: authResult.id,
    });

    return new Response(JSON.stringify(schema), {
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
