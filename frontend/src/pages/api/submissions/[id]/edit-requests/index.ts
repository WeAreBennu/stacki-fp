// Admin/developer view of every edit request on a submission (issue #88).

import type { APIRoute } from 'astro';
import { ZodError } from 'zod';
import { submissionIdSchema } from '@/lib/submissions/validation';
import { listEditRequestsForSubmission } from '@/lib/editRequests/editRequestService';
import { requireRole } from '@/lib/auth/requireRole';
import { safeApiErrorResponse } from '@/lib/errors/safeApiErrorResponse';

export const prerender = false;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

export const GET: APIRoute = async ({ params, locals }) => {
  const authResult = requireRole(locals, ['admin', 'developer']);
  if (authResult instanceof Response) return authResult;

  try {
    const { id } = submissionIdSchema.parse({ id: params.id });
    return json(await listEditRequestsForSubmission(id));
  } catch (error) {
    if (error instanceof ZodError) {
      return json({ error: 'Invalid submission ID', details: error.issues }, 400);
    }
    return safeApiErrorResponse(error);
  }
};
