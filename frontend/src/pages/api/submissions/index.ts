// Submissions API - List and search
// Part of Issue #15 - Implement Admin Submission Management

import type { APIRoute } from 'astro';
import { listSubmissions } from '@/lib/submissions/submissionService';
import { submissionFiltersSchema } from '@/lib/submissions/validation';
import { requireRole } from '@/lib/auth/requireRole';
import { ZodError } from 'zod';
import { safeApiErrorResponse } from '@/lib/errors/safeApiErrorResponse';
import { redactSubmission } from '@/lib/confidential/presentSubmission';

export const prerender = false;

export const GET: APIRoute = async ({ url, locals }) => {
  const authResult = requireRole(locals, ['admin', 'developer']);
  if (authResult instanceof Response) return authResult;

  try {
    // Parse query parameters
    const params = {
      search: url.searchParams.get('search') || undefined,
      status: url.searchParams.get('status')?.split(',') || undefined,
      user_id: url.searchParams.get('user_id') || undefined,
      date_from: url.searchParams.get('date_from') || undefined,
      date_to: url.searchParams.get('date_to') || undefined,
      page: url.searchParams.get('page') ? parseInt(url.searchParams.get('page')!) : 1,
      limit: url.searchParams.get('limit') ? parseInt(url.searchParams.get('limit')!) : 50,
    };

    // Validate filters
    const validatedFilters = submissionFiltersSchema.parse(params);

    // ITAR controlled rows only for verified US persons, and the list never
    // shows confidential values (the detail view does, and logs the read).
    const result = await listSubmissions({ ...validatedFilters, include_controlled: authResult.usPerson });
    const body = { ...result, submissions: result.submissions.map(redactSubmission) };

    return new Response(JSON.stringify(body), {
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

    return safeApiErrorResponse(error);
  }
};
