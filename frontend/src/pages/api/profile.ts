// The signed-in user's own account: read and save first name, last name
// and job title, and read (never write) their company name (#198), from the first-time account step (/auth/signup) and
// from My account (/account). Any authenticated role may call
// it, but it only ever reads or writes the caller's own row.
//
// After an admin set their password (mustChangePassword), the PUT must also
// carry `new_password`: it is set through the admin API, must differ from the
// temporary one, and clears the flag (src/lib/users/ownPassword.ts).

import type { APIRoute } from 'astro';
import { requireRole } from '@/lib/auth/requireRole';
import { accountProfileSchema } from '@/lib/validation/accountProfile';
import { getOwnAccount, updateOwnAccount } from '@/lib/users/updateOwnAccount';
import { isProfileComplete } from '@/lib/users/profileCompletion';
import { homeFor } from '@/lib/auth/routeAccess';
import { safeApiErrorResponse } from '@/lib/errors/safeApiErrorResponse';
import { changeOwnPassword, ownPasswordDeps, passwordStep } from '@/lib/users/ownPassword';
import { requestAccessToken } from '@/lib/auth/sessionClient';
import { userCompany } from '@/lib/companies/companyQueries';
import { createServerClient } from '@/lib/db/supabase';

export const prerender = false;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

export const GET: APIRoute = async ({ locals }) => {
  const user = requireRole(locals);
  if (user instanceof Response) return user;

  try {
    const [account, company] = await Promise.all([getOwnAccount(user.id), userCompany(createServerClient(), user.id)]);
    return json({
      email: user.email,
      ...account,
      company: company?.name ?? null,
      profileComplete: isProfileComplete({ role: user.role, ...account }),
      mustChangePassword: user.mustChangePassword,
    });
  } catch (error) {
    return safeApiErrorResponse(error);
  }
};

export const PUT: APIRoute = async ({ locals, request, cookies }) => {
  const user = requireRole(locals);
  if (user instanceof Response) return user;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Invalid JSON' }, 400);
  }

  const { new_password: newPassword, ...fields } = (body ?? {}) as Record<string, unknown>;
  const parsed = accountProfileSchema.safeParse(fields);
  const password = passwordStep(user.mustChangePassword, newPassword);
  if (!parsed.success || !password.ok) {
    const details = {
      ...(parsed.success ? {} : Object.fromEntries(parsed.error.issues.map((issue) => [issue.path.join('.') || 'form', issue.message]))),
      ...(password.ok ? {} : { new_password: password.message }),
    };
    return json({ error: 'Validation failed', details }, 400);
  }

  try {
    if (password.password) {
      const accessToken = await requestAccessToken(request, cookies);
      if (!accessToken) return json({ error: 'Unauthorized' }, 401);
      const changed = await changeOwnPassword(
        { userId: user.id, email: user.email, password: password.password, accessToken },
        ownPasswordDeps
      );
      if (!changed.ok) return json({ error: 'Validation failed', details: { new_password: changed.message } }, 400);
    }
    const account = await updateOwnAccount(user.id, parsed.data);
    const profileComplete = isProfileComplete({ role: user.role, ...account });
    // Where to go next: the password step (if any) is done by now.
    return json({ ...account, profileComplete, home: homeFor({ role: user.role, profileComplete, mustChangePassword: false }) });
  } catch (error) {
    return safeApiErrorResponse(error);
  }
};
