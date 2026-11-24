// GET and PUT /api/profile/contact as plain functions: the route only checks
// the session and passes the caller's id, the request body and the deps.

import { safeApiErrorResponse } from '@/lib/errors/safeApiErrorResponse';
import { accountContactSchema } from '@/lib/validation/accountContact';
import { getOwnContact, updateOwnContact, type OwnContactDeps } from './ownContact';

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

export async function ownContactGetResponse(deps: OwnContactDeps, userId: string): Promise<Response> {
  try {
    return json(await getOwnContact(deps.db, userId));
  } catch (error) {
    return safeApiErrorResponse(error);
  }
}

export async function ownContactPutResponse(deps: OwnContactDeps, userId: string, body: unknown): Promise<Response> {
  const parsed = accountContactSchema.safeParse(body ?? {});
  if (!parsed.success) {
    const details = Object.fromEntries(parsed.error.issues.map((issue) => [issue.path.join('.') || 'form', issue.message]));
    return json({ error: 'Validation failed', details }, 400);
  }
  try {
    return json(await updateOwnContact(deps, userId, parsed.data));
  } catch (error) {
    return safeApiErrorResponse(error);
  }
}
