// Submissions API - Single submission operations
// Part of Issue #15 - Implement Admin Submission Management

import type { APIRoute } from 'astro';
import { getSubmission, updateSubmission, SubmissionConflictError } from '@/lib/submissions/submissionService';
import { submissionIdSchema, updateSubmissionSchema } from '@/lib/submissions/validation';
import { getFormSchema } from '@/lib/forms/formService';
import { validateSubmission } from '@/lib/forms/submissionValidation';
import { requireRole } from '@/lib/auth/requireRole';
import { toggleLabelsOf } from '@/lib/forms/groupToggles';
import type { Submission } from '@/lib/submissions/types';
import { loadPinnedModules } from '@/lib/flows/flowService';
import { staffFlowView } from '@/lib/submissions/staffFlowSections';
import { flowEditSectionsOf } from '@/lib/submissions/staffFlowEditSections';
import { validateFlowSubmission } from '@/lib/flows/validateFlowSubmission';
import { BUILD_SHEET_FLOW } from '@/lib/flows/buildSheet';
import { getInternalData } from '@/lib/submissions/internalDataService';
import { createServerClient } from '@/lib/db/supabase';
import type { FlowAnswers } from '@/lib/flows/types';
import { ZodError } from 'zod';
import { safeApiErrorResponse } from '@/lib/errors/safeApiErrorResponse';

export const prerender = false;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

const notFound = () => json({ error: 'Submission not found' }, 404);

// An admin's edited form_data must pass the same structural validation as a
// client submit (#77): a schema-backed form validates against its FormSchema;
// a flow submission (pinned to module revisions) validates section by
// section, the same way a build sheet order does at submit.
async function formDataValidationError(submissionId: string, formData: Record<string, any>) {
  const submission = await getSubmission(submissionId);
  if (!submission) return null;

  if (submission.module_revisions) {
    const modules = await loadPinnedModules(submission.module_revisions);
    const result = validateFlowSubmission(BUILD_SHEET_FLOW, modules, formData);
    if (result.valid) return null;
    return json({ error: 'Validation failed', details: result.blockingErrors }, 400);
  }

  if (!submission.form_schema_id) return null;
  const schema = await getFormSchema(submission.form_schema_id);
  if (!schema) return null;

  const validation = validateSubmission(schema, formData);
  if (validation.valid) return null;
  return json({ error: 'Validation failed', details: validation.errors }, 400);
}

// The admin view shows group toggles by label. Labels are a display aid: a
// schema that is gone or cannot be loaded leaves the toggle ids showing.
async function labelSchema(formSchemaId: string | null) {
  if (!formSchemaId) return null;
  try {
    return await getFormSchema(formSchemaId);
  } catch {
    return null;
  }
}

// A flow submission's sections, read against the module revisions it was
// pinned to, with its internal (QP only) values. Any failure leaves the
// sections out; the admin view then falls back.
async function flowViewOf(submission: Submission) {
  if (!submission.module_revisions) return null;
  try {
    const modules = await loadPinnedModules(submission.module_revisions);
    const internal = await getInternalData(createServerClient(), submission.id);
    const answers = submission.form_data as FlowAnswers;
    return {
      ...staffFlowView(modules, answers, internal),
      flow_edit_sections: flowEditSectionsOf(modules, answers),
    };
  } catch {
    return null;
  }
}

async function present(submission: Submission) {
  const schema = await labelSchema(submission.form_schema_id);
  const flowView = await flowViewOf(submission);
  return {
    ...submission,
    toggle_labels: schema ? toggleLabelsOf(schema) : {},
    ...(flowView ?? {}),
  };
}

export const GET: APIRoute = async ({ params, locals }) => {
  const authResult = requireRole(locals, ['admin', 'developer']);
  if (authResult instanceof Response) return authResult;

  try {
    const validatedParams = submissionIdSchema.parse({ id: params.id });
    const submission = await getSubmission(validatedParams.id);

    if (!submission) return notFound();

    return json(await present(submission));
  } catch (error) {
    if (error instanceof ZodError) {
      return json({ error: 'Invalid submission ID', details: error.issues }, 400);
    }
    return safeApiErrorResponse(error);
  }
};

export const PATCH: APIRoute = async ({ params, request, locals }) => {
  const authResult = requireRole(locals, ['admin', 'developer']);
  if (authResult instanceof Response) return authResult;

  try {
    const validatedParams = submissionIdSchema.parse({ id: params.id });
    const body = await request.json();
    const { edit_reason, expected_version, ...updateFields } = updateSubmissionSchema.parse(body);

    if (updateFields.form_data) {
      const validationError = await formDataValidationError(validatedParams.id, updateFields.form_data);
      if (validationError) return validationError;
    }

    const submission = await updateSubmission(validatedParams.id, updateFields, {
      editedBy: authResult.id,
      editReason: edit_reason,
      expectedVersion: expected_version,
    });

    return json(await present(submission));
  } catch (error) {
    if (error instanceof ZodError) {
      return json({ error: 'Validation failed', details: error.issues }, 400);
    }
    if (error instanceof SubmissionConflictError) {
      return json({ error: error.message, current: await present(error.currentSubmission) }, 409);
    }
    if (error instanceof Error && error.message === 'Submission not found') {
      return notFound();
    }
    return safeApiErrorResponse(error);
  }
};
