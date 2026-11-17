// Form schema API - Roll back to an earlier revision
// Developer-only endpoint (QP team). Creates a new revision and an audit entry.

import type { APIRoute } from 'astro';
import { ZodError } from 'zod';
import { rollbackFormSchemaInput } from '@/lib/forms/validation';
import { rollbackFormSchema } from '@/lib/forms/rollbackFormSchema';
import { getFormSchemaVersion } from '@/lib/forms/formSchemaVersions';
import { FormNotFoundError, FormVersionNotFoundError } from '@/lib/forms/formErrors';
import { requireFormEditor, flowGuardError, flowRowError } from '@/lib/flows/requireFormEditor';
import { safeApiErrorResponse } from '@/lib/errors/safeApiErrorResponse';

export const prerender = false;

export const POST: APIRoute = async ({ params, request, locals }) => {
  const { id } = params;
  if (!id) {
    return new Response(JSON.stringify({ error: 'Form ID required' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  try {
    const editor = await requireFormEditor(locals, id);
    if (editor instanceof Response) return editor;

    const flowRow = flowRowError(editor.schema);
    if (flowRow) return flowRow;

    const body = await request.json();
    const input = rollbackFormSchemaInput.parse(body);

    // A module may not roll back to a revision that breaks a field the flow uses.
    if (editor.schema.kind === 'module') {
      const target = await getFormSchemaVersion(id, input.revision);
      const guardFailure = target ? flowGuardError(editor.schema, target.steps) : null;
      if (guardFailure) return guardFailure;
    }

    const schema = await rollbackFormSchema(id, input.revision, {
      editedBy: editor.user.id,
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
