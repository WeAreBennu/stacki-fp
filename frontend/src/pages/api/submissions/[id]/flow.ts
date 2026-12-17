// Staff-only API returning the pinned flow modules and answers for editing a
// submitted build sheet. Internal /api/* routes stay keyed by submission id.
import type { APIRoute } from 'astro';
import { requireRole } from '@/lib/auth/requireRole';
import { loadSubmissionFlowResponse } from '@/lib/flows/submissionFlowResponse';
import { getSubmission } from '@/lib/submissions/submissionService';
import { submissionIdSchema } from '@/lib/submissions/validation';

export const prerender = false;

const json = (body: unknown, status: number) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

export const GET: APIRoute = async ({ params, locals }) => {
  const authResult = requireRole(locals, ['admin', 'developer']);
  if (authResult instanceof Response) return authResult;

  const parsed = submissionIdSchema.safeParse({ id: params.id });
  if (!parsed.success) return json({ error: 'Invalid submission ID' }, 400);

  const submission = await getSubmission(parsed.data.id);
  if (!submission) return json({ error: 'Submission not found' }, 404);

  return loadSubmissionFlowResponse(submission);
};
