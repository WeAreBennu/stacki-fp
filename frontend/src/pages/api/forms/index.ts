// Form schema API - List all schemas
// Part of Form Builder MVP

import type { APIRoute } from 'astro';
import { listFormSchemas } from '@/lib/forms/formService';
import { canFillForm } from '@/lib/forms/formAccess';
import { requireRole } from '@/lib/auth/requireRole';
import { safeApiErrorResponse } from '@/lib/errors/safeApiErrorResponse';

export const prerender = false;

export const GET: APIRoute = async ({ locals }) => {
  const authResult = requireRole(locals);
  if (authResult instanceof Response) return authResult;

  try {
    // Staff see every row; a client sees only the build sheet flow.
    const schemas = (await listFormSchemas()).filter(schema => canFillForm(authResult.role, schema.kind));

    return new Response(JSON.stringify({ schemas }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    return safeApiErrorResponse(error);
  }
};
