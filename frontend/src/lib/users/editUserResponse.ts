// The HTTP reply for an editUser result: the saved user, 404 when there is
// no such user, or 409 naming the email field when another account uses it.

import type { EditUserResult } from './editUser';

export const EMAIL_TAKEN_MESSAGE = 'Another account already uses that email';

const json = (body: unknown, status: number) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

export function editUserResponse(result: EditUserResult): Response {
  if (result.ok) return json(result.user, 200);
  if (result.reason === 'not_found') return json({ error: 'User not found' }, 404);
  return json({ error: EMAIL_TAKEN_MESSAGE, details: [{ path: ['email'], message: EMAIL_TAKEN_MESSAGE }] }, 409);
}
