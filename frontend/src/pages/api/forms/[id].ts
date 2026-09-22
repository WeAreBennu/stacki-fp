// Form schema API - Get single schema
// Part of Form Builder MVP

import type { APIRoute } from 'astro';
import { getFormSchema } from '@/lib/forms/formService';
import { ensureFormAccess } from '@/lib/forms/permissionsService';
import { requireRole } from '@/lib/auth/requireRole';
import { safeApiErrorResponse } from '@/lib/errors/safeApiErrorResponse';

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

    return new Response(JSON.stringify(schema), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    return safeApiErrorResponse(error);
  }
};
