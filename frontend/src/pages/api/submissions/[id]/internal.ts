// Internal (QP only) answers of a build sheet: admin and developer only (#121).
import type { APIRoute } from 'astro';
import { requireRole } from '@/lib/auth/requireRole';
import { createServerClient } from '@/lib/db/supabase';
import { safeApiErrorResponse } from '@/lib/errors/safeApiErrorResponse';
import { loadPinnedModules } from '@/lib/flows/flowService';
import { saveInternalResponse } from '@/lib/submissions/internalDataResponse';
import { getSubmission } from '@/lib/submissions/submissionService';
import { submissionIdSchema } from '@/lib/submissions/validation';

export const prerender = false;

const json = (body: unknown, status: number) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

export const PUT: APIRoute = async ({ params, request, locals }) => {
  const authResult = requireRole(locals, ['admin', 'developer']);
  if (authResult instanceof Response) return authResult;

  const id = submissionIdSchema.safeParse({ id: params.id });
  if (!id.success) return json({ error: 'Invalid submission ID' }, 400);

  try {
    const submission = await getSubmission(id.data.id);
    if (!submission) return json({ error: 'Submission not found' }, 404);
    if (!submission.module_revisions) return json({ error: 'This submission has no internal fields' }, 400);

    const modules = await loadPinnedModules(submission.module_revisions);
    const body = await request.json().catch(() => null);
    return await saveInternalResponse({ db: createServerClient(), submission, modules, body, userId: authResult.id });
  } catch (error) {
    return safeApiErrorResponse(error);
  }
};
