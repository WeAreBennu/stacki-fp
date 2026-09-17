// Submissions API - Bulk operations
// Part of Issue #15 - Implement Admin Submission Management

import type { APIRoute } from 'astro';
import { bulkUpdateSubmissions } from '@/lib/submissions/submissionService';
import { bulkUpdateSchema } from '@/lib/submissions/validation';
import { requireRole } from '@/lib/auth/requireRole';
import { ZodError } from 'zod';

export const prerender = false;

export const POST: APIRoute = async ({ request, locals }) => {
  const authResult = requireRole(locals, ['admin', 'developer']);
  if (authResult instanceof Response) return authResult;

  try {
    const body = await request.json();
    
    // Validate bulk update input
    const validatedData = bulkUpdateSchema.parse(body);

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
        details: error.errors,
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
