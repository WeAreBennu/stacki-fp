// Form schema API - Update existing form
// Developer-only endpoint

import type { APIRoute } from 'astro';
import { ZodError } from 'zod';
import { updateFormSchemaInput } from '@/lib/forms/validation';
import { updateFormSchema } from '@/lib/forms/formService';
import { FormNotFoundError } from '@/lib/forms/formErrors';
import { requireFormEditor, flowGuardError } from '@/lib/flows/requireFormEditor';
import { safeApiErrorResponse } from '@/lib/errors/safeApiErrorResponse';

export const prerender = false;

export const PUT: APIRoute = async ({ params, request, locals }) => {
  try {
    const { id } = params;

    if (!id) {
      return new Response(JSON.stringify({ error: 'Form ID required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const editor = await requireFormEditor(locals, id);
    if (editor instanceof Response) return editor;

    const body = await request.json();
    const input = updateFormSchemaInput.parse(body);

    if (editor.schema.kind === 'flow') {
      return new Response(JSON.stringify({ error: 'The build sheet flow is defined in code' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const guardFailure = flowGuardError(editor.schema, input.steps);
    if (guardFailure) return guardFailure;

    const schema = await updateFormSchema(id, {
      name: input.name,
      description: input.description,
      documentNumber: input.documentNumber,
      documentRevision: input.documentRevision,
      version: input.version || 1,
      steps: input.steps,
    }, { editedBy: editor.user.id, editReason: input.edit_reason });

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

    if (error instanceof FormNotFoundError) {
      return new Response(JSON.stringify({ error: 'Form not found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    return safeApiErrorResponse(error);
  }
};
