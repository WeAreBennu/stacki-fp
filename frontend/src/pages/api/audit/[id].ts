// Audit log API - Single entry
// Part of Issue #16 - Create Audit Log Viewer

import type { APIRoute } from 'astro';
import { getAuditLog } from '@/lib/audit/auditService';
import { auditIdSchema } from '@/lib/audit/validation';
import { requireRole } from '@/lib/auth/requireRole';
import { ZodError } from 'zod';
import { safeApiErrorResponse } from '@/lib/errors/safeApiErrorResponse';

export const prerender = false;

export const GET: APIRoute = async ({ params, locals }) => {
  const authResult = requireRole(locals, ['admin', 'developer']);
  if (authResult instanceof Response) return authResult;

  try {
    // Validate audit log ID
    const validatedParams = auditIdSchema.parse({ id: params.id });

    const log = await getAuditLog(validatedParams.id, { includeControlled: authResult.usPerson });
    
    if (!log) {
      return new Response(JSON.stringify({ error: 'Audit log not found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify(log), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    if (error instanceof ZodError) {
      return new Response(JSON.stringify({
        error: 'Invalid audit log ID',
        details: error.issues,
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    return safeApiErrorResponse(error);
  }
};
