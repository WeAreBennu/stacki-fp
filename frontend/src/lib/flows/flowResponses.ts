// Load response for the build sheet: the flow, its pinned modules and the
// signed-in user's draft, ready for the browser to render. A client without
// a company is refused (./companyGuard.ts, #199).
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
import { draftPins } from '@/lib/flows/draftPins';
import { migrateFlowAnswers } from '@/lib/flows/migrateFlowAnswers';
import { prefillHeader } from '@/lib/flows/headerPrefill';
import { companyMainContact, userCompany } from '@/lib/companies/companyQueries';
import type { Company } from '@/lib/companies/types';
import { lacksCompany, noCompanyResponse } from '@/lib/flows/companyGuard';
import { createServerClient } from '@/lib/db/supabase';
import { getOwnContact, getOwnIdentity } from '@/lib/users/ownContact';
import type { AccountContact } from '@/lib/validation/accountContact';
import type { FlowAnswers, ModuleSchemas } from '@/lib/flows/types';

export function jsonResponse(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

// The header fields with no answer yet are filled in from the user's company,
// their own contact details (#125) and, failing their own, the company main
// contact. A new draft has none; an older one may lack details added since.
interface DrafterContext {
  userId: string;
  company: Company | null;
  own: AccountContact;
}

async function withHeader(
  answers: FlowAnswers,
  { userId, company, own }: DrafterContext,
  modules: ModuleSchemas,
): Promise<FlowAnswers> {
  const db = createServerClient();
  const [mainContact, drafter] = await Promise.all([
    companyMainContact(db, company),
    getOwnIdentity(db, userId),
  ]);
  return prefillHeader(answers, { company, mainContact, drafterId: userId, drafter, own }, modules);
}

export async function loadFlowResponse(user: AuthorizedUser): Promise<Response> {
  try {
    const company = await userCompany(createServerClient(), user.id);
    if (lacksCompany(user.role, company)) return noCompanyResponse();

    const form = await getFlowForm();
    if (!form) {
      return jsonResponse({ error: 'Build sheet not found' }, 404);
    }

    const draft = await getFlowDraft(form.id, user.id);
    const pins =
      draftPins(draft, BUILD_SHEET_FLOW.version) ??
      (await latestModuleRevisions(moduleSlugsOf(BUILD_SHEET_FLOW)));
    // A new client draft: switched-off (#123) and internal (#121) parts never reach the browser.
    const modules = clientModules(activeModules(await loadPinnedModules(pins)));
    // The saved contact goes to the browser too, for "save these changes to my account".
    const own = await getOwnContact(createServerClient(), user.id);
    const saved = draft
      ? (migrateFlowAnswers(draft.data, draft.flow_version ?? 1) as FlowAnswers)
      : emptyAnswers();
    const answers = await withHeader(saved, { userId: user.id, company, own }, modules);

    return jsonResponse(
      {
        formId: form.id,
        name: form.name,
        modules,
        pins,
        answers,
        position: draft?.flow_position ?? null,
        accountContact: own,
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
