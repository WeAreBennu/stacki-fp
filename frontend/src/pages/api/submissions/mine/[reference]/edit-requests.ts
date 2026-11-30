// Client edit requests on one of the signed-in customer's own submissions
// (issue #88), routed by reference (never the row id - AGENTS.md).

import type { APIRoute } from 'astro';
import { ZodError } from 'zod';
import { getMySubmissionByReference } from '@/lib/submissions/submissionService';
import {
  createEditRequest,
  listEditRequestsForSubmission,
  EditRequestNotAllowedError,
} from '@/lib/editRequests/editRequestService';
import { createEditRequestSchema } from '@/lib/editRequests/validation';
import { requireRole } from '@/lib/auth/requireRole';
import { safeApiErrorResponse } from '@/lib/errors/safeApiErrorResponse';

export const prerender = false;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

async function findOwnSubmission(reference: string, userId: string) {
  return getMySubmissionByReference(reference, userId);
}

// Every row this route returns is the signed-in user's own (requested_by
// filter), never another client's request for the same submission.
export const GET: APIRoute = async ({ params, locals }) => {
  const authResult = requireRole(locals);
  if (authResult instanceof Response) return authResult;

  try {
    const submission = await findOwnSubmission(params.reference ?? '', authResult.id);
    if (!submission) return json({ error: 'Submission not found' }, 404);

    const requests = await listEditRequestsForSubmission(submission.id);
    return json(requests.filter((r) => r.requested_by === authResult.id));
  } catch (error) {
    return safeApiErrorResponse(error);
  }
};

export const POST: APIRoute = async ({ params, request, locals }) => {
  const authResult = requireRole(locals);
  if (authResult instanceof Response) return authResult;

  try {
    const submission = await findOwnSubmission(params.reference ?? '', authResult.id);
    if (!submission) return json({ error: 'Submission not found' }, 404);

    const { message } = createEditRequestSchema.parse(await request.json());
    const editRequest = await createEditRequest({
      submissionId: submission.id,
      requestedBy: authResult.id,
      message,
    });

    return json(editRequest, 201);
  } catch (error) {
    if (error instanceof ZodError) {
      return json({ error: 'Validation failed', details: error.issues }, 400);
    }
    if (error instanceof EditRequestNotAllowedError) {
      return json({ error: error.message }, 409);
    }
    return safeApiErrorResponse(error);
  }
};
