// Submissions API - Single submission operations
// Part of Issue #15 - Implement Admin Submission Management

import type { APIRoute } from 'astro';
import { getSubmission, updateSubmission, SubmissionConflictError } from '@/lib/submissions/submissionService';
import { getDraftSubmission } from '@/lib/submissions/draftSubmissions';
import { submissionIdSchema, updateSubmissionSchema } from '@/lib/submissions/validation';
import { getFormSchema } from '@/lib/forms/formService';
import { validateSubmission } from '@/lib/forms/submissionValidation';
import { requireRole } from '@/lib/auth/requireRole';
import { toggleLabelsOf } from '@/lib/forms/groupToggles';
import type { Submission } from '@/lib/submissions/types';
import { loadPinnedModules } from '@/lib/flows/flowService';
import { staffFlowView } from '@/lib/submissions/staffFlowSections';
import { staffEditModules, validateStaffFlowEdit } from '@/lib/submissions/staffFlowEdit';
import type { FormDataErrors } from '@/lib/submissions/formDataErrors';
import { getInternalData } from '@/lib/submissions/internalDataService';
import { createServerClient } from '@/lib/db/supabase';
import type { FlowAnswers } from '@/lib/flows/types';
import { ZodError } from 'zod';
import { safeApiErrorResponse } from '@/lib/errors/safeApiErrorResponse';

export const prerender = false;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

const notFound = () => json({ error: 'Submission not found' }, 404);

type FormDataCheck =
  | { valid: true; input: Pick<Submission, 'form_data' | 'rule_warnings'> }
  | { valid: false; details: FormDataErrors };

// An admin's edited form_data passes the same checks as a client submit (#77)
// and is stored as that check cleans it: calculated values recomputed, hidden
// answers dropped, rule warnings brought up to date. Null when there is
// nothing to check it against.
async function checkFormData(submission: Submission, formData: Submission['form_data']): Promise<FormDataCheck | null> {
  if (submission.module_revisions) {
    const result = validateStaffFlowEdit(await loadPinnedModules(submission.module_revisions), formData);
    return result.valid
      ? { valid: true, input: { form_data: result.data as Submission['form_data'], rule_warnings: result.warnings } }
      : { valid: false, details: result.blockingErrors };
  }

  const schema = submission.form_schema_id ? await getFormSchema(submission.form_schema_id) : null;
  if (!schema) return null;
  const result = validateSubmission(schema, formData);
  return result.valid ? { valid: true, input: { form_data: result.data } } : { valid: false, details: result.errors };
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
    if (submission.is_live_draft) {
      const { flow_sections } = staffFlowView(modules, submission.form_data as FlowAnswers, { data: {}, version: 0 });
      return { flow_sections };
    }
    const internal = await getInternalData(createServerClient(), submission.id);
    return {
      ...staffFlowView(modules, submission.form_data as FlowAnswers, internal),
      flow_edit_modules: staffEditModules(modules),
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
    const submission = (await getSubmission(validatedParams.id)) ?? (await getDraftSubmission(validatedParams.id));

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

    let checked: Pick<Partial<Submission>, 'form_data' | 'rule_warnings'> = {};
    if (updateFields.form_data) {
      const current = await getSubmission(validatedParams.id);
      if (!current) return notFound();
      const check = await checkFormData(current, updateFields.form_data);
      if (check && !check.valid) return json({ error: 'Validation failed', details: check.details }, 400);
      if (check) checked = check.input;
    }

    const submission = await updateSubmission(validatedParams.id, { ...updateFields, ...checked }, {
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
