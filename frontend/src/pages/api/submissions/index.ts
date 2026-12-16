// Submissions API - List and search
// Part of Issue #15 - Implement Admin Submission Management

import type { APIRoute } from 'astro';
import { listSubmissions } from '@/lib/submissions/submissionService';
import { listDraftSubmissions } from '@/lib/submissions/draftSubmissions';
import { mergeSubmissionsAndDrafts, shouldIncludeDrafts } from '@/lib/submissions/mergeDrafts';
import { annotatePendingEditRequests } from '@/lib/submissions/annotatePendingEditRequests';
import { submissionFiltersSchema } from '@/lib/submissions/validation';
import { requireRole } from '@/lib/auth/requireRole';
import { ZodError } from 'zod';
import { safeApiErrorResponse } from '@/lib/errors/safeApiErrorResponse';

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
      company: url.searchParams.get('company') || undefined,
      date_from: url.searchParams.get('date_from') || undefined,
      date_to: url.searchParams.get('date_to') || undefined,
      page: url.searchParams.get('page') ? parseInt(url.searchParams.get('page')!) : 1,
      limit: url.searchParams.get('limit') ? parseInt(url.searchParams.get('limit')!) : 50,
    };

    // Validate filters
    const validatedFilters = submissionFiltersSchema.parse(params);

    // Fetch submissions and (when draft status is included) live drafts from form_drafts
    const drafts = shouldIncludeDrafts(validatedFilters.status)
      ? await listDraftSubmissions(validatedFilters)
      : [];
    const fetchFilters =
      drafts.length > 0 && validatedFilters.page > 1
        ? { ...validatedFilters, page: 1, limit: validatedFilters.page * validatedFilters.limit }
        : validatedFilters;
    const rawResult = await listSubmissions(fetchFilters);
    const result =
      drafts.length > 0
        ? {
            ...rawResult,
            ...mergeSubmissionsAndDrafts(
              {
                submissions: rawResult.submissions,
                total: rawResult.total,
                page: validatedFilters.page,
                limit: validatedFilters.limit,
              },
              drafts,
            ),
          }
        : rawResult;
    result.submissions = await annotatePendingEditRequests(result.submissions);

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
