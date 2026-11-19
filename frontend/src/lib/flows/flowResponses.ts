// Load response for the build sheet: the flow, its pinned modules and the
// signed-in user's draft, ready for the browser to render.
import * as Sentry from '@sentry/astro';
import type { AuthorizedUser } from '@/lib/auth/requireRole';
import { safeApiErrorResponse } from '@/lib/errors/safeApiErrorResponse';
import { BUILD_SHEET_FLOW, moduleSlugsOf } from '@/lib/flows/buildSheet';
import { emptyAnswers } from '@/lib/flows/answers';
import { activeModules } from '@/lib/flows/activeModules';
import { clientModules } from '@/lib/flows/clientModules';
import { MissingModuleError, MissingRevisionError } from '@/lib/flows/flowErrors';
import { getFlowDraft } from '@/lib/flows/flowDrafts';
import { getFlowForm, latestModuleRevisions, loadPinnedModules } from '@/lib/flows/flowService';
import { migrateFlowAnswers } from '@/lib/flows/migrateFlowAnswers';
import { prefillHeader } from '@/lib/flows/headerPrefill';
import { userCompany } from '@/lib/companies/companyQueries';
import { createServerClient } from '@/lib/db/supabase';
import type { FlowAnswers, ModuleSchemas } from '@/lib/flows/types';

export function jsonResponse(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

// A new draft starts with the header filled in from the user's company.
async function newDraftAnswers(userId: string, modules: ModuleSchemas): Promise<FlowAnswers> {
  const company = await userCompany(createServerClient(), userId);
  return prefillHeader(emptyAnswers(), { company }, modules);
}

export async function loadFlowResponse(user: AuthorizedUser): Promise<Response> {
  try {
    const form = await getFlowForm();
    if (!form) {
      return jsonResponse({ error: 'Build sheet not found' }, 404);
    }

    const draft = await getFlowDraft(form.id, user.id);
    const pins =
      draft?.module_revisions ??
      (await latestModuleRevisions(moduleSlugsOf(BUILD_SHEET_FLOW)));
    // A new client draft: switched-off (#123) and internal (#121) parts never reach the browser.
    const modules = clientModules(activeModules(await loadPinnedModules(pins)));
    const answers = draft
      ? migrateFlowAnswers(draft.data, draft.flow_version ?? 1)
      : await newDraftAnswers(user.id, modules);

    return jsonResponse(
      {
        formId: form.id,
        name: form.name,
        modules,
        pins,
        answers,
        position: draft?.flow_position ?? null,
      },
      200,
    );
  } catch (error) {
    if (error instanceof MissingRevisionError || error instanceof MissingModuleError) {
      Sentry.captureException(error);
      return jsonResponse(
        { error: 'This build sheet version is no longer available. Contact QP.' },
        409,
      );
    }
    return safeApiErrorResponse(error);
  }
}
