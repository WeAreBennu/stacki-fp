// Backs the CSS preview on the customer detail page (issue #13 follow-up):
// the same section/field data the real PDF prints, as JSON instead of
// rendered bytes, so the preview shows the same information without
// generating or storing a file just to look at it.
import type { APIRoute } from 'astro';
import { getMySubmissionByReference } from '@/lib/submissions/submissionService';
import { submissionReferenceSchema } from '@/lib/submissions/validation';
import { requireRole } from '@/lib/auth/requireRole';
import { CLIENT_AUDIENCE, loadSubmissionSections } from '@/lib/pdf';
import { ZodError } from 'zod';
import { safeApiErrorResponse } from '@/lib/errors/safeApiErrorResponse';

export const prerender = false;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

export const GET: APIRoute = async ({ params, locals }) => {
  const authResult = requireRole(locals);
  if (authResult instanceof Response) return authResult;

  try {
    const { reference } = submissionReferenceSchema.parse({ reference: params.reference });
    const submission = await getMySubmissionByReference(reference, authResult.id);
    if (!submission) return json({ error: 'Submission not found' }, 404);

    const sections = await loadSubmissionSections(submission as any, CLIENT_AUDIENCE);

    return json({
      documentNumber: submission.document_number ?? null,
      documentRevision: submission.document_revision ?? null,
      submittedAt: submission.created_at,
      sections,
    });
  } catch (error) {
    if (error instanceof ZodError) {
      return json({ error: 'Invalid submission reference', details: error.issues }, 400);
    }
    return safeApiErrorResponse(error);
  }
};
