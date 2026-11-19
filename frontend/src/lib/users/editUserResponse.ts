// The HTTP reply for an editUser result: the saved user, 404 when there is
// no such user, 409 naming the email field when another account uses it, or
// 400 naming the company field when the company is missing or inactive.

import type { EditUserResult } from './editUser';
import { COMPANY_REQUIRED_MESSAGE } from './validation';

export const EMAIL_TAKEN_MESSAGE = 'Another account already uses that email';
export const COMPANY_INACTIVE_MESSAGE = 'That company is deactivated or no longer exists. Choose an active company.';

const json = (body: unknown, status: number) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

export function editUserResponse(result: EditUserResult): Response {
  if (result.ok) return json(result.user, 200);
  if (result.reason === 'not_found') return json({ error: 'User not found' }, 404);
  if (result.reason !== 'email_taken') {
    const message = result.reason === 'company_required' ? COMPANY_REQUIRED_MESSAGE : COMPANY_INACTIVE_MESSAGE;
    return json({ error: message, details: [{ path: ['company_id'], message }] }, 400);
  }
  return json({ error: EMAIL_TAKEN_MESSAGE, details: [{ path: ['email'], message: EMAIL_TAKEN_MESSAGE }] }, 409);
}
