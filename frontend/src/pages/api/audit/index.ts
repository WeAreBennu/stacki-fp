// Audit log API - List
// Part of Issue #16 - Create Audit Log Viewer

import type { APIRoute } from 'astro';
import { listAuditLogs } from '@/lib/audit/auditService';
import { auditFiltersSchema } from '@/lib/audit/validation';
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
      user_id: url.searchParams.get('user_id') || undefined,
      action: url.searchParams.get('action')?.split(',') || undefined,
      resource_type: url.searchParams.get('resource_type')?.split(',') || undefined,
      date_from: url.searchParams.get('date_from') || undefined,
      date_to: url.searchParams.get('date_to') || undefined,
      page: url.searchParams.get('page') ? parseInt(url.searchParams.get('page')!) : 1,
      limit: url.searchParams.get('limit') ? parseInt(url.searchParams.get('limit')!) : 50,
    };

    // Validate filters
    const validatedFilters = auditFiltersSchema.parse(params);

    // Fetch audit logs
    const result = await listAuditLogs({ ...validatedFilters, include_controlled: authResult.usPerson });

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
