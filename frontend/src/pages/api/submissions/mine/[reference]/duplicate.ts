// Duplicate a past build sheet (Phase II SOW 3b): a client copies one of
// their own submissions, found by reference, into a new build sheet draft.
// Only the answers are copied (see lib/flows/duplicate). Body:
// { replaceDraft?: boolean }; without it an existing draft gives a 409
// with code 'draft_exists'.
import type { APIRoute } from 'astro';
import { requireRole } from '@/lib/auth/requireRole';
import { submissionReferenceSchema } from '@/lib/submissions/validation';
import { duplicateBodySchema } from '@/lib/flows/duplicate/duplicateBodySchema';
import { duplicateFlowResponse } from '@/lib/flows/duplicate/duplicateFlowResponse';
import { jsonResponse } from '@/lib/flows/flowResponses';

export const prerender = false;

async function bodyOf(request: Request): Promise<unknown> {
  const text = await request.text();
  if (!text.trim()) return {};
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

export const POST: APIRoute = async ({ params, locals, request }) => {
  const user = requireRole(locals, ['client']);
  if (user instanceof Response) return user;

  const reference = submissionReferenceSchema.safeParse({ reference: params.reference });
  if (!reference.success) {
    return jsonResponse({ error: 'Invalid submission reference', details: reference.error.issues }, 400);
  }
  const body = duplicateBodySchema.safeParse(await bodyOf(request));
  if (!body.success) {
    return jsonResponse({ error: 'Invalid request body', details: body.error.issues }, 400);
  }

  return duplicateFlowResponse(user, {
    reference: reference.data.reference,
    replaceDraft: body.data.replaceDraft,
  });
};
