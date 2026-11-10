// "Reuse" (issue #13): creates a new draft pre-filled from one of the
// signed-in customer's own past submissions, through the existing draft
// save path (saveDraft). Only form_data is copied - status, version,
// review_notes, reviewed_by and any other audit/internal field never are.
import type { APIRoute } from 'astro';
import { getMySubmissionByReference } from '@/lib/submissions/submissionService';
import { submissionReferenceSchema } from '@/lib/submissions/validation';
import { requireRole } from '@/lib/auth/requireRole';
import { saveDraft, getFormSchema } from '@/lib/forms/formService';
import { ZodError } from 'zod';
import { safeApiErrorResponse } from '@/lib/errors/safeApiErrorResponse';

export const prerender = false;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

const notFound = () => json({ error: 'Submission not found' }, 404);

export const POST: APIRoute = async ({ params, locals }) => {
  const authResult = requireRole(locals);
  if (authResult instanceof Response) return authResult;

  try {
    const { reference } = submissionReferenceSchema.parse({ reference: params.reference });
    const submission = await getMySubmissionByReference(reference, authResult.id);
    if (!submission) return notFound();

    const formId = submission.form_schema_id ?? submission.form_id;
    if (!formId) return json({ error: 'This submission has no form to reuse' }, 422);

    const draft = await saveDraft({
      form_id: formId,
      user_id: authResult.id,
      current_step: 0,
      completed_steps: [],
      data: submission.form_data,
    });

    const form = await getFormSchema(formId);
    return json({ draft, formSlug: form?.slug ?? null }, 201);
  } catch (error) {
    if (error instanceof ZodError) {
      return json({ error: 'Invalid submission reference', details: error.issues }, 400);
    }
    return safeApiErrorResponse(error);
  }
};
