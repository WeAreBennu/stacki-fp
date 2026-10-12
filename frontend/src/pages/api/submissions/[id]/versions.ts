// Version history for a submission - part of #45 (QP team editing capability).

import type { APIRoute } from 'astro';
import { getSubmission, listSubmissionVersions } from '@/lib/submissions/submissionService';
import { canViewSubmission } from '@/lib/confidential/access';
import { presentVersion } from '@/lib/confidential/presentSubmission';
import { submissionIdSchema } from '@/lib/submissions/validation';
import { requireRole } from '@/lib/auth/requireRole';
import { ZodError } from 'zod';
import { safeApiErrorResponse } from '@/lib/errors/safeApiErrorResponse';

export const prerender = false;

export const GET: APIRoute = async ({ params, locals }) => {
  const authResult = requireRole(locals, ['admin', 'developer']);
  if (authResult instanceof Response) return authResult;

  try {
    const { id } = submissionIdSchema.parse({ id: params.id });
    const submission = await getSubmission(id);
    if (!submission || !canViewSubmission(authResult, submission)) {
      return new Response(JSON.stringify({ error: 'Submission not found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const formId = submission.form_schema_id ?? '';
    const versions = await Promise.all((await listSubmissionVersions(id)).map((v) => presentVersion(v, formId)));

    return new Response(JSON.stringify(versions), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    if (error instanceof ZodError) {
      return new Response(JSON.stringify({
        error: 'Invalid submission ID',
        details: error.issues,
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    return safeApiErrorResponse(error);
  }
};
