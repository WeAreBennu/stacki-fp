// Read-only detail for one of the signed-in customer's own submissions
// (issue #13), looked up by its human-readable reference, never its row id.
// review_notes, reviewed_by and version history are never included.

import type { APIRoute } from 'astro';
import { getMySubmissionByReference } from '@/lib/submissions/submissionService';
import { submissionReferenceSchema } from '@/lib/submissions/validation';
import { requireRole } from '@/lib/auth/requireRole';
import { ZodError } from 'zod';
import { safeApiErrorResponse } from '@/lib/errors/safeApiErrorResponse';

export const prerender = false;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

const notFound = () => json({ error: 'Submission not found' }, 404);

export const GET: APIRoute = async ({ params, locals }) => {
  const authResult = requireRole(locals);
  if (authResult instanceof Response) return authResult;

  try {
    const { reference } = submissionReferenceSchema.parse({ reference: params.reference });
    const submission = await getMySubmissionByReference(reference, authResult.id);
    if (!submission) return notFound();

    return json(submission);
  } catch (error) {
    if (error instanceof ZodError) {
      return json({ error: 'Invalid submission reference', details: error.issues }, 400);
    }
    return safeApiErrorResponse(error);
  }
};
