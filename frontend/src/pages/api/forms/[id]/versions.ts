// Form schema API - Revision history
// Developer-only endpoint (QP team)

import type { APIRoute } from 'astro';
import { listFormSchemaVersions } from '@/lib/forms/formSchemaVersions';
import { requireRole } from '@/lib/auth/requireRole';
import { safeApiErrorResponse } from '@/lib/errors/safeApiErrorResponse';

export const prerender = false;

export const GET: APIRoute = async ({ params, locals }) => {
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
    const versions = await listFormSchemaVersions(id);

    return new Response(JSON.stringify({ versions }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    return safeApiErrorResponse(error);
  }
};
