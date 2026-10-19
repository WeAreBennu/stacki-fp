// Submissions API - Bulk operations
// Part of Issue #15 - Implement Admin Submission Management

import type { APIRoute } from 'astro';
import { bulkUpdateSubmissions, findControlledIds } from '@/lib/submissions/submissionService';
import { bulkUpdateSchema } from '@/lib/submissions/validation';
import { requireRole } from '@/lib/auth/requireRole';
import { ZodError } from 'zod';
import { safeApiErrorResponse } from '@/lib/errors/safeApiErrorResponse';

export const prerender = false;

export const POST: APIRoute = async ({ request, locals }) => {
  const authResult = requireRole(locals, ['admin', 'developer']);
  if (authResult instanceof Response) return authResult;

  try {
    const body = await request.json();
    
    // Validate bulk update input
    const validatedData = bulkUpdateSchema.parse(body);

    // Unverified staff cannot see ITAR controlled submissions, so they
    // cannot change them either.
    if (!authResult.usPerson && (await findControlledIds(validatedData.ids)).length > 0) {
      return new Response(JSON.stringify({ error: 'Some submissions were not found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    await bulkUpdateSubmissions(validatedData);

    return new Response(JSON.stringify({ 
      success: true,
      updated: validatedData.ids.length,
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    if (error instanceof ZodError) {
      return new Response(JSON.stringify({
        error: 'Validation failed',
        details: error.issues,
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    return safeApiErrorResponse(error);
  }
};
