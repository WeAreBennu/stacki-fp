// A client works on a build sheet only while linked to a company (#199): a
// submission is recorded under the submitter's company. A client an admin
// removed from their company cannot open, save or send the build sheet; the
// load, draft save and submit refuse with a message to contact QP. Their
// draft is kept and comes back once an admin links them again. Staff may
// have no company.

import type { createServerClient } from '@/lib/db/supabase';
import { userCompany } from '@/lib/companies/companyQueries';
import type { Company } from '@/lib/companies/types';
import type { UserRole } from '@/lib/users/types';

type ServiceClient = ReturnType<typeof createServerClient>;

export const NO_COMPANY_MESSAGE =
  'Your account is not linked to a company, so you cannot start or send a build sheet. Contact QP to link your account to your company.';

export function lacksCompany(role: UserRole, company: Company | null): boolean {
  return role === 'client' && company === null;
}

export function noCompanyResponse(): Response {
  return new Response(JSON.stringify({ error: NO_COMPANY_MESSAGE, reason: 'no_company' }), {
    status: 403,
    headers: { 'Content-Type': 'application/json' },
  });
}

// The refusal for a client without a company, or null to go on.
export async function companyRefusal(supabase: ServiceClient, user: { id: string; role: UserRole }): Promise<Response | null> {
  if (user.role !== 'client') return null;
  return lacksCompany(user.role, await userCompany(supabase, user.id)) ? noCompanyResponse() : null;
}
