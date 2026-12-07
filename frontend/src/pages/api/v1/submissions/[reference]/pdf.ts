// GET /api/v1/submissions/{reference}/pdf: the internal (QP) PDF of one
// submission (API key only). The PDF comes from staffPdf, the one seam to
// swap when PDFs are stored on submit.

import { invalidRequest, submissionNotFound } from '@/lib/publicApi/responses';
import { staffPdf } from '@/lib/publicApi/staffPdf';
import { findSubmissionRow } from '@/lib/publicApi/submissionRows';
import { withApiKey } from '@/lib/publicApi/withApiKey';
import { submissionReferenceSchema } from '@/lib/submissions/validation';

export const prerender = false;

export const GET = withApiKey(async ({ params }, db) => {
  const parsed = submissionReferenceSchema.safeParse({ reference: params.reference });
  if (!parsed.success) return invalidRequest(parsed.error);

  const submission = await findSubmissionRow(db, parsed.data.reference);
  if (!submission) return submissionNotFound();

  const { bytes, filename } = await staffPdf(db, submission);
  return new Response(bytes as unknown as BodyInit, {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Cache-Control': 'no-store',
    },
  });
});
