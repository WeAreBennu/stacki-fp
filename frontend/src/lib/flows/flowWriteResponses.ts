// Write responses for the build sheet: the draft save and the order submit. Each
// validates the request, pins the order to its module revisions and writes it.
import * as Sentry from '@sentry/astro';
import type { AuthorizedUser } from '@/lib/auth/requireRole';
import { safeApiErrorResponse } from '@/lib/errors/safeApiErrorResponse';
import type { FormSchema } from '@/lib/forms/types';
import { submitForm } from '@/lib/forms/formService';
import { BUILD_SHEET_FLOW } from '@/lib/flows/buildSheet';
import { flowAnswersSchema } from '@/lib/flows/flowAnswersSchema';
import { activeModules } from '@/lib/flows/activeModules';
import { clientModules } from '@/lib/flows/clientModules';
import { MissingModuleError, MissingRevisionError } from '@/lib/flows/flowErrors';
import { draftPins } from '@/lib/flows/draftPins';
import { getFlowDraft, saveFlowDraft } from '@/lib/flows/flowDrafts';
import { jsonResponse } from '@/lib/flows/flowResponses';
import { companyRefusal } from '@/lib/flows/companyGuard';
import { createServerClient } from '@/lib/db/supabase';
import { loadPinnedModules } from '@/lib/flows/flowService';
import { migrateFlowAnswers } from '@/lib/flows/migrateFlowAnswers';
import { validateFlowSubmission } from '@/lib/flows/validateFlowSubmission';
import { issueDetails, parsePins, saveBodySchema } from '@/lib/flows/flowWriteSchemas';
import type { FlowAnswers, FlowPosition } from '@/lib/flows/types';

function validationFailed(details: Record<string, unknown>): Response {
  return jsonResponse({ error: 'Validation failed', details }, 400);
}

function failure(error: unknown): Response {
  if (error instanceof MissingRevisionError || error instanceof MissingModuleError) {
    Sentry.captureException(error);
    return jsonResponse(
      { error: 'This build sheet version is no longer available. Contact QP.' },
      409,
    );
  }
  return safeApiErrorResponse(error);
}

export async function saveFlowDraftResponse(
  schema: FormSchema,
  user: AuthorizedUser,
  body: unknown,
): Promise<Response> {
  try {
    const refusal = await companyRefusal(createServerClient(), user);
    if (refusal) return refusal;

    const parsed = saveBodySchema.safeParse(body);
    if (!parsed.success) return validationFailed(issueDetails(parsed.error, 'body'));

    const answers = flowAnswersSchema.safeParse(parsed.data.data);
    if (!answers.success) {
      return validationFailed({ envelope: issueDetails(answers.error, 'envelope') });
    }

    // A draft keeps the pins it was started with; a first save, or the first
    // save after a flow version change, takes the body pins.
    const draft = await getFlowDraft(schema.id, user.id);
    const keptPins = draftPins(draft, BUILD_SHEET_FLOW.version);
    const pins = keptPins ?? parsePins(parsed.data.pins);
    if (!pins) return jsonResponse({ error: 'Pins required' }, 400);

    // Only body pins are checked; later saves reuse the draft's pins.
    if (!keptPins) await loadPinnedModules(pins);
    const saved = await saveFlowDraft({
      formId: schema.id,
      userId: user.id,
      data: answers.data as FlowAnswers,
      position: parsed.data.position as FlowPosition,
      pins,
      flowVersion: BUILD_SHEET_FLOW.version,
    });
    return jsonResponse({ draft: saved }, 200);
  } catch (error) {
    return failure(error);
  }
}

// afterSubmit runs once the order is written (PDF-on-submit); it must not
// throw, so the order is answered 200 whatever happens there.
export async function submitFlowResponse(
  schema: FormSchema,
  user: AuthorizedUser,
  body: unknown,
  afterSubmit: (submissionId: string) => Promise<void>,
): Promise<Response> {
  try {
    const refusal = await companyRefusal(createServerClient(), user);
    if (refusal) return refusal;

    const envelope = (body ?? {}) as { data?: unknown; pins?: unknown };
    const draft = await getFlowDraft(schema.id, user.id);
    const pins = draftPins(draft, BUILD_SHEET_FLOW.version) ?? parsePins(envelope.pins);
    if (!pins) return jsonResponse({ error: 'Pins required' }, 400);

    // A client submits against what it was shown: switched-off parts (#123)
    // and internal fields (#121) are unknown here, so they never block and a
    // posted value is refused.
    const modules = clientModules(activeModules(await loadPinnedModules(pins)));
    const answers = migrateFlowAnswers(
      envelope.data,
      draft?.flow_version ?? BUILD_SHEET_FLOW.version,
    );
    const result = validateFlowSubmission(BUILD_SHEET_FLOW, modules, answers);
    if (!result.valid) {
      return validationFailed(result.blockingErrors);
    }

    const id = await submitForm({
      form_id: schema.id,
      user_id: user.id,
      data: result.data as unknown as Record<string, Record<string, any>>,
      module_revisions: pins,
      flow_version: BUILD_SHEET_FLOW.version,
      rule_warnings: result.warnings,
    });
    await afterSubmit(id);
    return jsonResponse({ id }, 200);
  } catch (error) {
    return failure(error);
  }
}
