// Form schema API - Get single schema
// Part of Form Builder MVP

import type { APIRoute } from 'astro';
import { getFormSchema, deleteFormSchema } from '@/lib/forms/formService';
import { FormNotFoundError } from '@/lib/forms/formErrors';
import { ensureFormAccess } from '@/lib/forms/permissionsService';
import { requireRole } from '@/lib/auth/requireRole';
import { safeApiErrorResponse } from '@/lib/errors/safeApiErrorResponse';
import { isControlledForm } from '@/lib/confidential/protectFormData';
import { getItarMarking } from '@/lib/confidential/marking';

export const prerender = false;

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

    if (!schema) {
      return new Response(JSON.stringify({ error: 'Form not found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const accessCheck = await ensureFormAccess(id, authResult);
    if (accessCheck) return accessCheck;

    // A form with confidential fields is shown with the ITAR marking.
    const body = isControlledForm(schema) ? { ...schema, itar_marking: await getItarMarking() } : schema;

    return new Response(JSON.stringify(body), {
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
