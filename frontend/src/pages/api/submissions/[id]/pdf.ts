// Download a submission as a PDF (issue #11). Same access as the
// submission detail route, widened to the submitter: staff (admin,
// developer) may fetch any submission, a client only their own. Not
// found and not permitted both read as 404, so a guessed id never
// confirms a submission exists.
import type { APIRoute } from 'astro';
import * as Sentry from '@sentry/astro';
import { getSubmission } from '@/lib/submissions/submissionService';
import { submissionIdSchema } from '@/lib/submissions/validation';
import { requireRole } from '@/lib/auth/requireRole';
import { createAuditLogEntry } from '@/lib/audit/auditService';
import { logger } from '@/lib/logging/logger';
import {
  buildPdfInput,
  loadBrandAssets,
  CLIENT_AUDIENCE,
  loadSubmissionSections,
  type SectionsAudience,
  lookupReviewerEmail,
  pdfFilename,
  renderSubmissionPdf,
} from '@/lib/pdf';
import { ZodError } from 'zod';

import { getInternalData } from '@/lib/submissions/internalDataService';
import { createServerClient } from '@/lib/db/supabase';

export const prerender = false;

const STAFF = ['admin', 'developer'];

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

const notFound = () => json({ error: 'Submission not found' }, 404);

export const GET: APIRoute = async ({ params, url, locals }) => {
  const authResult = requireRole(locals);
  if (authResult instanceof Response) return authResult;

  try {
    const { id } = submissionIdSchema.parse({ id: params.id });
    const submission = await getSubmission(id);
    if (!submission) return notFound();

    const isStaff = STAFF.includes(authResult.role);
    if (!isStaff && submission.user_id !== authResult.id) return notFound();

    const copy = isStaff && url.searchParams.get('copy') === 'internal' ? 'internal' : 'customer';

    // The internal copy shows the internal (QP only) fields; the customer copy never does (#121).
    const audience: SectionsAudience =
      copy === 'internal'
        ? { kind: 'staff', internal: (await getInternalData(createServerClient(), submission.id)).data }
        : CLIENT_AUDIENCE;
    const sections = await loadSubmissionSections(submission, audience);
    const reviewedByEmail = copy === 'internal' ? await lookupReviewerEmail(submission.reviewed_by) : null;
    const pdfInput = buildPdfInput(submission, sections, copy, reviewedByEmail);
    const assets = await loadBrandAssets();
    const bytes = await renderSubmissionPdf(pdfInput, assets);

    await createAuditLogEntry({
      user_id: authResult.id,
      action: 'VIEW',
      resource_type: 'submission',
      resource_id: id,
    }).catch(() => {
      // The download already happened; an audit-log outage should not
      // block it (AGENTS.md: core functionality degrades gracefully).
    });

    return new Response(bytes as unknown as BodyInit, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${pdfFilename(submission.document_number ?? null, copy)}"`,
      },
    });
  } catch (error) {
    if (error instanceof ZodError) {
      return json({ error: 'Invalid submission ID', details: error.issues }, 400);
    }
    // Covers both PdfGenerationError and an unresolved flow (missing
    // module/revision): the raw submission stays reachable from the admin
    // submission view even when the PDF cannot be built. Logged (never
    // confidential form data) so a real failure is still visible in
    // production, same as safeApiErrorResponse elsewhere.
    const message = error instanceof Error ? error.message : String(error);
    logger.error('PDF generation failed', { submissionId: params.id, error: message });
    Sentry.captureException(error);

    return json(
      { error: 'Could not generate the PDF for this submission. The submission data is still available.' },
      500,
    );
  }
};
