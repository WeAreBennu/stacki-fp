// Form schema API - Update existing form
// Developer-only endpoint

import type { APIRoute } from 'astro';
import { ZodError } from 'zod';
import { updateFormSchemaInput } from '@/lib/forms/validation';
import { requireRole } from '@/lib/auth/requireRole';

export const prerender = false;

export const PUT: APIRoute = async ({ params, request, locals }) => {
  const authResult = requireRole(locals, ['developer']);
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
    const input = updateFormSchemaInput.parse(body);

    // TODO: Implement updateFormSchema in formService
    // For now, return success
    return new Response(
      JSON.stringify({
        id,
        name: input.name,
        description: input.description,
        version: input.version,
        steps: input.steps,
        updated_at: new Date().toISOString(),
      }),
      {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    if (error instanceof ZodError) {
      return new Response(
        JSON.stringify({ error: 'Validation failed', details: error.issues }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
