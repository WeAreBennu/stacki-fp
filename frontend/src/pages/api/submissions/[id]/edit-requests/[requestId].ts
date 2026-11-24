// Admin/developer approve or decline of a client edit request (issue #88).
// Approving does not itself change the submission - the admin still makes
// the edit through the existing audited staff edit path, with an edit
// reason referencing this request.

import type { APIRoute } from 'astro';
import { ZodError, z } from 'zod';
import { resolveEditRequest, EditRequestNotPendingError } from '@/lib/editRequests/editRequestService';
import { resolveEditRequestSchema } from '@/lib/editRequests/validation';
import { requireRole } from '@/lib/auth/requireRole';
import { safeApiErrorResponse } from '@/lib/errors/safeApiErrorResponse';

export const prerender = false;

const requestIdSchema = z.object({ requestId: z.string().uuid('Invalid request ID') });

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

export const PATCH: APIRoute = async ({ params, request, locals }) => {
  const authResult = requireRole(locals, ['admin', 'developer']);
  if (authResult instanceof Response) return authResult;

  try {
    const { requestId } = requestIdSchema.parse({ requestId: params.requestId });
    const { status, resolution_note } = resolveEditRequestSchema.parse(await request.json());

    const updated = await resolveEditRequest(requestId, {
      status,
      resolvedBy: authResult.id,
      resolutionNote: resolution_note,
    });

    return json(updated);
  } catch (error) {
    if (error instanceof ZodError) {
      return json({ error: 'Validation failed', details: error.issues }, 400);
    }
    if (error instanceof EditRequestNotPendingError) {
      return json({ error: error.message }, 409);
    }
    if (error instanceof Error && error.message === 'Edit request not found') {
      return json({ error: error.message }, 404);
    }
    return safeApiErrorResponse(error);
  }
};
