// Customer-safe PDF download (issue #13): looked up by reference and scoped
// to the signed-in user's own submissions, never a raw id. Reuses the same
// rendering as the staff PDF route (#11), always the customer copy.
import type { APIRoute } from 'astro';
import * as Sentry from '@sentry/astro';
import { getMySubmissionByReference } from '@/lib/submissions/submissionService';
import { submissionReferenceSchema } from '@/lib/submissions/validation';
import { requireRole } from '@/lib/auth/requireRole';
import { createAuditLogEntry } from '@/lib/audit/auditService';
import { logger } from '@/lib/logging/logger';
import { pdfFilename } from '@/lib/pdf';
import { createSubmissionPdfDeps, submissionPdfBytes } from '@/lib/pdf/stored';
import { createServerClient } from '@/lib/db/supabase';
import { ZodError } from 'zod';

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

    // The copy stored on submit while current, else rendered now (ADR 0001 D4).
    const bytes = await submissionPdfBytes(createSubmissionPdfDeps(createServerClient()), submission, 'customer');

    await createAuditLogEntry({
      user_id: authResult.id,
      action: 'VIEW',
      resource_type: 'submission',
      resource_id: submission.id,
    }).catch(() => {
      // The download already happened; an audit-log outage should not
      // block it (AGENTS.md: core functionality degrades gracefully).
    });

    return new Response(bytes as unknown as BodyInit, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${pdfFilename(submission.document_number ?? null, 'customer')}"`,
      },
    });
  } catch (error) {
    if (error instanceof ZodError) {
      return json({ error: 'Invalid submission reference', details: error.issues }, 400);
    }
    const message = error instanceof Error ? error.message : String(error);
    logger.error('PDF generation failed', { reference: params.reference, error: message });
    Sentry.captureException(error);

    return json(
      { error: 'Could not generate the PDF for this submission. The submission data is still available.' },
      500,
    );
  }
};
