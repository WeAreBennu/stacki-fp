// Form schema API - Get single schema
// Part of Form Builder MVP

import type { APIRoute } from 'astro';
import { getFormSchema, deleteFormSchema } from '@/lib/forms/formService';
import { FormNotFoundError } from '@/lib/forms/formErrors';
import { ensureFormAccess } from '@/lib/forms/permissionsService';
import { requireRole } from '@/lib/auth/requireRole';
import { safeApiErrorResponse } from '@/lib/errors/safeApiErrorResponse';
import { BUILD_SHEET_FLOW, moduleSlugsOf } from '@/lib/flows/buildSheet';
import type { FormSchema } from '@/lib/forms/types';

export const prerender = false;

// The flow row and any module the flow reads cannot be deleted. A missing
// row gives no conflict, so deleteFormSchema reports it as 404.
function deleteConflict(schema: FormSchema | null): string | null {
  if (schema?.kind === 'flow') return 'The build sheet flow cannot be deleted';
  if (schema?.kind === 'module' && moduleSlugsOf(BUILD_SHEET_FLOW).includes(schema.slug)) {
    return 'This module is used by the build sheet flow';
  }
  return null;
}

export const GET: APIRoute = async ({ params, locals }) => {
  const authResult = requireRole(locals);
  if (authResult instanceof Response) return authResult;

  try {
    const { id } = params;
    
    if (!id) {
      return new Response(JSON.stringify({ error: 'Form ID required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const schema = await getFormSchema(id);

    // A client never learns that a module exists: same answer as a missing form.
    const hiddenFromClient = authResult.role === 'client' && schema?.kind === 'module';
    if (!schema || hiddenFromClient) {
      return new Response(JSON.stringify({ error: 'Form not found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const accessCheck = await ensureFormAccess(id, authResult);
    if (accessCheck) return accessCheck;

    return new Response(JSON.stringify(schema), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    return safeApiErrorResponse(error);
  }
};

// Developer-only soft delete. Revisions and the slug are kept.
export const DELETE: APIRoute = async ({ params, locals }) => {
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
    const schema = await getFormSchema(id);
    const conflict = deleteConflict(schema);
    if (conflict) {
      return new Response(JSON.stringify({ error: conflict }), {
        status: 409,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    await deleteFormSchema(id, { editedBy: authResult.id });
    return new Response(null, { status: 204 });
  } catch (error) {
    if (error instanceof FormNotFoundError) {
      return new Response(JSON.stringify({ error: 'Form not found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    return safeApiErrorResponse(error);
  }
};
