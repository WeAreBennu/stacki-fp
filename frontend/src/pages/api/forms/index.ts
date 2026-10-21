// Form schema API - List all schemas
// Part of Form Builder MVP

import type { APIRoute } from 'astro';
import { listFormSchemas } from '@/lib/forms/formService';
import { listAccessibleFormIds } from '@/lib/forms/permissionsService';
import { requireRole } from '@/lib/auth/requireRole';
import { safeApiErrorResponse } from '@/lib/errors/safeApiErrorResponse';

export const prerender = false;

export const GET: APIRoute = async ({ locals }) => {
  const authResult = requireRole(locals);
  if (authResult instanceof Response) return authResult;

  try {
    let schemas = await listFormSchemas();

    // admin/developer manage forms and need to see all of them; a client
    // only sees forms they've been explicitly granted access to.
    // Modules are internal building blocks: a client never sees them.
    if (authResult.role === 'client') {
      const accessibleIds = new Set(await listAccessibleFormIds(authResult.id));
      schemas = schemas.filter(schema => accessibleIds.has(schema.id) && schema.kind !== 'module');
    }

    return new Response(JSON.stringify({ schemas }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    return safeApiErrorResponse(error);
  }
};
