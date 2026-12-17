import type { APIRoute } from 'astro';
import { loadAnalytics, type AnalyticsDbClient } from '@/lib/analytics/loadAnalytics';
import { analyticsRangeSchema } from '@/lib/analytics/range';
import { requireRole } from '@/lib/auth/requireRole';
import { json, validationResponse } from '@/lib/companies/companyResponses';
import { createServerClient } from '@/lib/db/supabase';
import { safeApiErrorResponse } from '@/lib/errors/safeApiErrorResponse';

export const prerender = false;

export const GET: APIRoute = async ({ url, locals }) => {
  const authResult = requireRole(locals, ['admin']);
  if (authResult instanceof Response) return authResult;

  const rawRange = url.searchParams.get('range') ?? undefined;
  const parsed = analyticsRangeSchema.safeParse(rawRange);
  if (!parsed.success) return validationResponse(parsed.error);

  try {
    const data = await loadAnalytics(createServerClient() as unknown as AnalyticsDbClient, parsed.data);
    return json(data);
  } catch (error) {
    return safeApiErrorResponse(error);
  }
};
