// Audit log API - Single entry
// Part of Issue #16 - Create Audit Log Viewer

import type { APIRoute } from 'astro';
import { getAuditLog } from '@/lib/audit/auditService';
import { auditIdSchema } from '@/lib/audit/validation';
import { requireRole } from '@/lib/auth/requireRole';
import { ZodError } from 'zod';

export const prerender = false;

export const GET: APIRoute = async ({ params, locals }) => {
  const authResult = requireRole(locals, ['admin', 'developer']);
  if (authResult instanceof Response) return authResult;

  try {
    // Validate audit log ID
    const validatedParams = auditIdSchema.parse({ id: params.id });

    const log = await getAuditLog(validatedParams.id);
    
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
