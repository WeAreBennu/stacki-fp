// The signed-in user's own account page (/auth/signup): read and save first
// name, last name, company and job title. Any authenticated role may call
// it, but it only ever reads or writes the caller's own row.

import type { APIRoute } from 'astro';
import { requireRole } from '@/lib/auth/requireRole';
import { accountProfileSchema } from '@/lib/validation/accountProfile';
import { getOwnAccount, updateOwnAccount } from '@/lib/users/updateOwnAccount';
import { isProfileComplete } from '@/lib/users/profileCompletion';
import { safeApiErrorResponse } from '@/lib/errors/safeApiErrorResponse';

export const prerender = false;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

export const GET: APIRoute = async ({ locals }) => {
  const user = requireRole(locals);
  if (user instanceof Response) return user;

  try {
    const account = await getOwnAccount(user.id);
    return json({ email: user.email, ...account, profileComplete: isProfileComplete({ role: user.role, ...account }) });
  } catch (error) {
    return safeApiErrorResponse(error);
  }
};

export const PUT: APIRoute = async ({ locals, request }) => {
  const user = requireRole(locals);
  if (user instanceof Response) return user;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Invalid JSON' }, 400);
  }

  const parsed = accountProfileSchema.safeParse(body);
  if (!parsed.success) {
    const details = Object.fromEntries(parsed.error.issues.map((issue) => [issue.path.join('.') || 'form', issue.message]));
    return json({ error: 'Validation failed', details }, 400);
  }

  try {
    const account = await updateOwnAccount(user.id, parsed.data);
    return json({ ...account, profileComplete: isProfileComplete({ role: user.role, ...account }) });
  } catch (error) {
    return safeApiErrorResponse(error);
  }
};
