// Form submission API
// Part of Form Builder MVP

import type { APIRoute } from 'astro';
import { getFormSchema, submitForm } from '@/lib/forms/formService';
import { validateSubmission } from '@/lib/forms/submissionValidation';
import { formAccessError } from '@/lib/forms/formAccess';
import { requireRole } from '@/lib/auth/requireRole';
import { safeApiErrorResponse } from '@/lib/errors/safeApiErrorResponse';
import { submitFlowResponse } from '@/lib/flows/flowWriteResponses';
import { createServerClient } from '@/lib/db/supabase';
import { recordValidationEvents } from '@/lib/analytics/recordValidationEvents';
import { getSubmission } from '@/lib/submissions/submissionService';
import { createSubmissionPdfDeps, storeSubmissionPdfs } from '@/lib/pdf/stored';
import { canonicalSiteUrl } from '@/lib/auth/emailLink';
import { createSubmissionNoticeDeps } from '@/lib/notifications/createSubmissionNoticeDeps';
import { notifySubmission } from '@/lib/notifications/submissionNotice';
import { runAfterResponse, type WaitUntilContext } from '@/lib/runtime/runAfterResponse';

export const prerender = false;

// PDF-on-submit (ADR 0001 D4): both copies are rendered and stored after the
// response when the Workers context is there, inline otherwise. A failure
// is logged and reported, never returned: the submit already succeeded.
function pdfOnSubmit(locals: App.Locals): (submissionId: string) => Promise<void> {
  const context = (locals as { cfContext?: WaitUntilContext }).cfContext;
  return (submissionId) =>
    runAfterResponse(context, () =>
      storeSubmissionPdfs(createSubmissionPdfDeps(createServerClient()), getSubmission, submissionId),
    );
}

// Emails the QP team (#12), on the same terms as the PDFs: after the
// response, and a failure never reaches the client.
function noticeOnSubmit(locals: App.Locals, origin: string): (submissionId: string) => Promise<void> {
  const context = (locals as { cfContext?: WaitUntilContext }).cfContext;
  const siteUrl = canonicalSiteUrl(import.meta.env.PUBLIC_SITE_URL, origin);
  return (submissionId) =>
    runAfterResponse(context, () =>
      notifySubmission(createSubmissionNoticeDeps(createServerClient(), siteUrl), submissionId),
    );
}

function logValidationErrors(locals: App.Locals, formSlug: string, details: unknown): Promise<void> {
  const context = (locals as { cfContext?: WaitUntilContext }).cfContext;
  return runAfterResponse(context, () =>
    recordValidationEvents(createServerClient(), formSlug, details),
  );
}

export const POST: APIRoute = async ({ params, request, locals, url }) => {
  const authResult = requireRole(locals);
  if (authResult instanceof Response) return authResult;
  const sendNotice = noticeOnSubmit(locals, url.origin);
  const storePdfs = pdfOnSubmit(locals);
  const afterSubmit = async (submissionId: string) => {
    await sendNotice(submissionId);
    await storePdfs(submissionId);
  };

  try {
    const { id: formId } = params;
    const userId = authResult.id;

    if (!formId) {
      return new Response(JSON.stringify({ error: 'Form ID required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const body = await request.json();

    const schema = await getFormSchema(formId);
    if (!schema) {
      return new Response(JSON.stringify({ error: 'Form not found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const accessCheck = formAccessError(authResult.role, schema.kind);
    if (accessCheck) return accessCheck;

    const formSlug = schema.slug ?? schema.id;
    if (schema.kind === 'flow') {
      const response = await submitFlowResponse(schema, authResult, body, afterSubmit);
      if (response.status === 400) {
        const failed = await response.clone().json().catch(() => null);
        if (failed?.details) await logValidationErrors(locals, formSlug, failed.details);
      }
      return response;
    }

    const { data } = body;
    if (!data) {
      return new Response(JSON.stringify({ error: 'Form data required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const validation = validateSubmission(schema, data);
    if (!validation.valid) {
      await logValidationErrors(locals, formSlug, validation.errors);
      return new Response(
        JSON.stringify({ error: 'Validation failed', details: validation.errors }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const submissionId = await submitForm({
      form_id: formId,
      user_id: userId,
      data: validation.data,
    });
    await afterSubmit(submissionId);

    return new Response(JSON.stringify({ id: submissionId }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
      });
  } catch (error) {
    return safeApiErrorResponse(error);
  }
};
