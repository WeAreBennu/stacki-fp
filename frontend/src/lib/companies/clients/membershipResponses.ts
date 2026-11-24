// The HTTP replies of the company clients API (/api/companies/<id>/clients*,
// #199). Linking or moving reads like a user edit (../../users/editUserResponse.ts),
// plus a refusal for staff accounts; removing answers 404 for a user who is
// not in the company.

import { editUserResponse } from '@/lib/users/editUserResponse';
import { json } from '../companyResponses';
import type { AssignClientResult } from './assignClient';
import type { UnlinkClientResult } from './unlinkClient';

export const NOT_CLIENT_MESSAGE = 'Only client accounts belong to a company here. Change a staff account on the Users page.';
export const NOT_MEMBER_MESSAGE = 'That user is not in this company';

export function assignClientResponse(result: AssignClientResult): Response {
  if (!result.ok && result.reason === 'not_client') return json({ error: NOT_CLIENT_MESSAGE }, 400);
  return editUserResponse(result as Exclude<AssignClientResult, { reason: 'not_client' }>);
}

export function unlinkClientResponse(result: UnlinkClientResult): Response {
  return result.ok ? json(result.user) : json({ error: NOT_MEMBER_MESSAGE }, 404);
}
