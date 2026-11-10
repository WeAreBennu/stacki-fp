// Customer submission history (issue #13). Unlike /api/submissions, this
// route has no role restriction (any signed-in user may list their own
// submissions) and always forces filters.user_id to the signed-in user's
// own id - a client-supplied user_id is never trusted or even accepted.

import type { APIRoute } from 'astro';
import { listMySubmissions } from '@/lib/submissions/submissionService';
import { customerSubmissionFiltersSchema } from '@/lib/submissions/validation';
import { requireRole } from '@/lib/auth/requireRole';
import { ZodError } from 'zod';
import { safeApiErrorResponse } from '@/lib/errors/safeApiErrorResponse';

export const prerender = false;

export const GET: APIRoute = async ({ url, locals }) => {
  const authResult = requireRole(locals);
  if (authResult instanceof Response) return authResult;

  try {
    const params = {
      search: url.searchParams.get('search') || undefined,
      status: url.searchParams.get('status')?.split(',') || undefined,
      date_from: url.searchParams.get('date_from') || undefined,
      date_to: url.searchParams.get('date_to') || undefined,
      page: url.searchParams.get('page') ? parseInt(url.searchParams.get('page')!) : 1,
      limit: url.searchParams.get('limit') ? parseInt(url.searchParams.get('limit')!) : 50,
    };

    const validatedFilters = customerSubmissionFiltersSchema.parse(params);
    const result = await listMySubmissions(authResult.id, validatedFilters);

    return new Response(JSON.stringify(result), {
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
