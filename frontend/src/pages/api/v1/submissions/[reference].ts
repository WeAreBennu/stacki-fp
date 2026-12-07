// GET /api/v1/submissions/{reference}: the staff view of one submission
// (API key only). See docs/api.md and /api/v1/openapi.json.

import { getApiSubmission } from '@/lib/publicApi/getApiSubmission';
import { apiJson, invalidRequest, submissionNotFound } from '@/lib/publicApi/responses';
import { withApiKey } from '@/lib/publicApi/withApiKey';
import { submissionReferenceSchema } from '@/lib/submissions/validation';

export const prerender = false;

export const GET = withApiKey(async ({ params }, db) => {
  const parsed = submissionReferenceSchema.safeParse({ reference: params.reference });
  if (!parsed.success) return invalidRequest(parsed.error);

  const submission = await getApiSubmission(db, parsed.data.reference);
  return submission ? apiJson(submission) : submissionNotFound();
});
